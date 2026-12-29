  // ═════════ 🍮 布丁大闯关（2026-12-22 加）═════════
  // 原创的闯关淘汰赛：大家是一颗会抖的布丁，3 关，每关随机一种玩法，慢的 / 掉下去的淘汰，最后一颗戴皇冠。电脑补到至少 8 颗。
  // 5 种关：🌀 转转棒赛跑（转转棒 / 大锤 / 推推墙，先到终点的过关）· ☁️ 云梯（会动的平台一路往上）· 🧱 地板掉掉掉（闪红就掉）· 🍽️ 摇摇盘（会歪、会变小、中间有转转棒）· ⚽ 推大球（两队，推过对面底线）
  // 操作：左手摇杆走；⬆️ 跳；💨 扑（往前冲一下，撞到人会把他撞飞）。镜头固定在后上方跟着你，不用转镜头。赛跑掉下去回存档点，生存关掉下去就淘汰。
  // 同步：每台手机自己算自己的布丁（不等网络），'obm' 位置（POS_T，只留最新）；别人的布丁用插值画。
  //  · 会动的机关不同步：每台手机用同一个种子（g.seed + 第几关）+ 同一个钟（obEl）自己算，所以大家看到的一样。钟：房主每秒发 'obk'（他那关过了几毫秒），别人取最大的差。
  //  · 过关 / 掉下去：自己的手机发现 → 'obf' / 'obx' 马上告诉房主 → 房主 save 进 g.q / g.x，够人了就结算、进下一关。电脑由房主算。
  //  · 推大球的球：房主算，'obs'（POS_T）发给大家；每个人的位置消息带 p = 推的力气。
  // 一个人玩（只有你 + 电脑）：完全不用网络（obSave 直接改自己手机的 S；不广播）。飞机上也能玩。
  // 画面：three.js（cmLoad3()）；载不到 / 平均一格超过 55ms（< 18 帧）→ 2D 斜俯视（照样能玩）。
  // 人物：每个人是自己的角色（chx3），头上顶一颗会抖的布丁（r3.who 一关一关沿用，离开 / 换 2D 时 dispose）。脸会照情况变。
  // 好玩的：扑到人 = 撞飞 + 记仇（ob.foe）；从上面跳到别人头上 = 踩头弹高高；落后的人脚步快一点（b.ru）；淘汰的人可以丢番茄（'obr'，1 秒后落地，看到红圈就走开）；倒数时按跳 = 跳舞。结束每人一句好笑称号（g.fun）。
  // 前缀：ob / OB（标识符、DOM id、消息类型）；CSS class 用 .ob-。
  const OB = { SPD: 6.2, ACC: 42, AIR: 16, G: 24, JV: 8.4, DV: 9, DT: 0.35, REC: 0.45, DCD: 0.9, R: 0.42, SLIDE: 14, SEND: 80, CD1: 5, CDN: 7.5, RES: 3, RACE_T: 80, SURV_T: 85, BALL_T: 45, KILL: -9, H: 1.35, SLOW: 0.055, WARN: 1.2, BR: 2.2, GONE: 6000, TOM: 7000, TF: 1050, BUF: 140 };
  const OB_K = {
    spin: { e: '🌀', n: '转转棒赛跑', race: 1, tip: '跳过转转棒，躲大锤和推推墙，冲到终点' },
    climb: { e: '☁️', n: '云梯', race: 1, tip: '跳上会动的平台，一路往上爬到终点' },
    floor: { e: '🧱', n: '地板掉掉掉', tip: '闪红的地板马上就掉，快走开，别掉下去' },
    tilt: { e: '🍽️', n: '摇摇盘', tip: '盘子会歪、会变小，中间还有转转棒，别滑下去' },
    ball: { e: '⚽', n: '推大球', team: 1, tip: '两队对推：把大球推过对面的底线' },
  };
  const OB_TC = ['#e5484d', '#4c7dff'], OB_TN = ['🔴 红队', '🔵 蓝队'], OB_PC = [0xf3e3c0, 0xffd27a, 0x8fd0ff, 0xff8a7a, 0xb9a2ff, 0x9be3a8];
  const OB_EMO = ['👏', '😂', '😱', '🔥', '💪'];
  let ob = null;
  POS_T.add('obm'); POS_T.add('obk'); POS_T.add('obs'); // 位置 / 钟 / 球：排队只留最新
  (() => { const s = document.createElement('style'); s.textContent = `
#obCv{background:#8ecff5}
#obCv>canvas.ob3d{z-index:0}
#obCv>canvas.ob2d{z-index:1;pointer-events:none}
.ob-hud{position:absolute;inset:0;z-index:4;pointer-events:none;font-variant-numeric:tabular-nums}
.ob-chip{position:absolute;top:8px;box-sizing:border-box;padding:6px 10px 7px;border-radius:12px;background:rgba(18,29,65,.7);border:1px solid var(--hair2);box-shadow:0 6px 18px rgba(0,0,0,.3);color:var(--ink);line-height:1.2;white-space:nowrap}
.ob-info{left:calc(8px + env(safe-area-inset-left));max-width:128px;overflow:hidden}
.ob-info small{display:block;font-size:10px;color:var(--mute)}.ob-info b{display:block;font:800 13px var(--fd);color:var(--gold2);overflow:hidden;text-overflow:ellipsis}
.ob-mid{left:50%;transform:translateX(-50%);text-align:center;min-width:104px}
.ob-mid b{display:block;font:900 16px var(--fd);color:var(--gold2)}.ob-mid span{display:block;font-size:11px;margin-top:1px}.ob-mid span.go{color:#ffb4a8}
.ob-feed{position:absolute;right:calc(8px + env(safe-area-inset-right));top:8px;width:118px;display:flex;flex-direction:column;align-items:flex-end;gap:3px}
.ob-feed div{max-width:100%;box-sizing:border-box;padding:2px 8px;border-radius:8px;background:rgba(18,29,65,.66);font-size:11px;line-height:15px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:rowin .25s both}
.ob-feed div.me{box-shadow:inset 0 0 0 1px rgba(255,207,61,.6)}
.ob-msg{position:absolute;left:50%;top:17%;transform:translateX(-50%);width:min(300px,80%);box-sizing:border-box;padding:13px 14px 12px;border-radius:16px;background:rgba(18,29,65,.76);border:1px solid var(--hair2);text-align:center;color:var(--ink);display:none}
.ob-msg.on{display:block}
.ob-say{position:absolute;left:50%;top:18%;transform:translateX(-50%);max-width:86%;padding:8px 16px;border-radius:99px;background:rgba(18,29,65,.8);border:1px solid var(--hair2);box-shadow:0 6px 18px rgba(0,0,0,.3);font:900 17px/1.25 var(--fd);color:var(--gold2);white-space:nowrap;display:none}
.ob-say.on{display:block;animation:obSay .22s both}
@keyframes obSay{from{transform:translateX(-50%) scale(.6)}70%{transform:translateX(-50%) scale(1.08)}to{transform:translateX(-50%)}}
.ob-msg h4{margin:6px 0 0;font:900 46px/1 var(--fd);color:var(--gold2)}
.ob-msg h5{margin:0 0 5px;font:900 20px/1.2 var(--fd);color:var(--gold2)}
.ob-msg p{margin:4px 0 0;font-size:12.5px;line-height:1.45}.ob-msg p.m{color:var(--mute)}.ob-msg p.w{color:#ffd9a8;font-weight:800}
.ob-pad{position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;justify-content:space-between;align-items:flex-end;padding:0 calc(12px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));pointer-events:none;user-select:none;-webkit-user-select:none}
.ob-pad>*{pointer-events:auto}
#obCv.spec .ob-pad,#obCv.over .ob-pad{display:none}
.ob-joy{position:relative;width:128px;height:128px;border-radius:50%;background:radial-gradient(circle,rgba(18,29,65,.28) 55%,rgba(255,255,255,.2));border:1px solid rgba(255,255,255,.4);touch-action:none;box-sizing:border-box}
.ob-joy b{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3cf,#e2a94a 70%,#8a5a1c);box-shadow:0 3px 10px rgba(0,0,0,.5);pointer-events:none}
.ob-joy:not(.on) b{transition:transform .12s ease-out}
.ob-btns{position:relative;width:176px;height:150px;pointer-events:none}
.ob-b{pointer-events:auto;position:absolute;border-radius:50%;border:1.5px solid rgba(255,255,255,.5);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;line-height:1;touch-action:none;-webkit-tap-highlight-color:transparent;background:radial-gradient(circle at 40% 30%,rgba(44,67,128,.82),rgba(19,31,68,.86));box-shadow:0 6px 16px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.12);padding:0;overflow:hidden}
.ob-b small{font-size:10px;font-weight:800;margin-top:3px;color:#ffe08a}
.ob-b::after{content:'';position:absolute;inset:0;background:conic-gradient(rgba(0,0,0,.6) calc(var(--cd,0) * 1turn),transparent 0);pointer-events:none}
.ob-b.ju{right:0;bottom:0;width:100px;height:100px;font-size:36px;border-color:var(--gold);box-shadow:0 0 0 4px rgba(255,207,61,.18),0 6px 18px rgba(0,0,0,.45)}
.ob-b.di{right:104px;bottom:58px;width:72px;height:72px;font-size:27px}
.ob-b.on{transform:scale(.93);border-color:#fff}
.ob-spec{position:absolute;left:0;right:0;bottom:0;z-index:5;display:none;flex-direction:column;align-items:center;gap:8px;padding:0 12px calc(14px + env(safe-area-inset-bottom));pointer-events:none}
#obCv.spec .ob-spec{display:flex}#obCv.over .ob-spec{display:none}
.ob-spec>*{pointer-events:auto}
.ob-who{display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:99px;background:rgba(18,29,65,.72);border:1px solid var(--hair2);color:var(--ink);font-size:13px;max-width:100%;box-sizing:border-box}
.ob-who span{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ob-who small{color:var(--mute);font-size:11px;white-space:nowrap}
.ob-who button{width:34px;height:34px;border-radius:50%;border:1px solid var(--hair2);background:rgba(255,255,255,.08);color:var(--ink);font-size:14px;padding:0;flex:none}
.ob-emo{display:flex;gap:8px}
.ob-emo button{width:48px;height:48px;border-radius:50%;border:1px solid var(--hair2);background:rgba(18,29,65,.72);font-size:24px;line-height:1;padding:0}
.ob-emo button:active{transform:scale(.9)}
.ob-emo #obTom{position:relative;overflow:hidden;border-color:#ff7a66;background:rgba(150,36,30,.85)}.ob-emo #obTom.no{display:none}
.ob-emo #obTom::after{content:'';position:absolute;inset:0;background:conic-gradient(rgba(0,0,0,.66) calc(var(--cd,0) * 1turn),transparent 0);pointer-events:none}
#obCv .endcard.ob-end{animation:obEnd .45s 2.7s both}
#obCv .endcard.ob-end.now{animation:none}
@keyframes obEnd{from{opacity:0;visibility:hidden}to{opacity:1;visibility:visible}}
#obCv .endcard .erow b small{color:var(--mute)}
@media (orientation:landscape) and (max-height:560px){
.ob-pad{padding:0 calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left))}
.ob-joy{width:104px;height:104px}.ob-joy b{width:42px;height:42px;margin:-21px 0 0 -21px}
.ob-btns{width:150px;height:118px}
.ob-b.ju{width:82px;height:82px;font-size:29px}.ob-b.di{right:86px;bottom:44px;width:60px;height:60px;font-size:22px}
.ob-msg{top:50px;padding:8px 12px 9px;width:min(320px,46%)}.ob-msg h4{font-size:32px;margin-top:3px}.ob-msg h5{font-size:16px;margin-bottom:2px}.ob-msg p{font-size:11.5px;margin-top:2px}
.ob-spec{flex-direction:row;justify-content:center;gap:12px;padding-bottom:calc(8px + env(safe-area-inset-bottom))}
.ob-emo button{width:42px;height:42px;font-size:21px}
.ob-feed{width:150px}
.ob-say{top:52px;font-size:15px;padding:6px 14px}
}
`; document.head.appendChild(s); })();
  // ── 小工具 ──
  const obG = () => S && S.phase === 'play' && S.game === 'rush' && S.g;
  const obKey = G => 'ob:' + G.seed + ':' + G.round;
  const obEl = G => fx.tk(obKey(G)) / 1000 - (G.round > 1 ? OB.CDN : OB.CD1) + (ob && ob.round === G.round ? (ob.off || 0) + (ob.tOff || 0) : 0); // 这一关开始了几秒（倒数时是负的）；off = 跟房主对的钟，tOff = 测试快转
  const obLocal = G => { G = G || obG(); return !!G && role === 'host' && G.ids.includes(me.id) && G.ids.every(id => id === me.id || isBot(id)) && S.players.every(p => p.id === me.id || p.bot || isBot(p.id)); }; // 房间里只有我 + 电脑：不用网络
  function obSave(fn) { // 一个人玩：直接改自己手机的状态（不碰服务器）；有别人：照常 save
    if (!obLocal()) return saveSure(fn, () => role === 'host'); // 谁过关 / 谁掉了：断网要再试，不然这关会卡住
    const next = JSON.parse(JSON.stringify(S)); if (fn(next) === false) return Promise.resolve(false);
    S = next; render(); return Promise.resolve(true);
  }
  const obSend = m => { if (!obLocal()) bcast(m); };
  function obNow(m) { if (obLocal()) return; bcast(m); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 过关 / 掉下去：不排队，马上送
  const obRng = s => { s = (s >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const obName = id => (id === me.id ? '你' : pname(id));
  const obNum = (v, d) => +(+v).toFixed(d);
  const obNeed = n => (n >= 12 ? 8 : 6); // 第 1 关留几个（第 2 关再留一半，决赛只留 1 个）
  // ── 关卡：每台手机用同一个种子算出一样的关（平台、机关、存档点、终点）──
  function obLevel(kind, seed, n) {
    const R = obRng(seed), rr = (a, b) => a + R() * (b - a), L = { kind, seed, n, plats: [], obs: [], cps: [], path: [], fin: null, finY: 0, sp: [], camH: 5.6, camD: 9.6, kill: OB.KILL, race: OB_K[kind] && OB_K[kind].race ? 1 : 0, resp: 0, sky: 0x8ecff5 };
    const P = (x, z, w, d, y, o) => { const p = { x, z, w, d, y, th: 0.7, c: 0, cx: x, cy: y, cz: z, dx: 0, dy: 0, dz: 0, ...o }; L.plats.push(p); if (!p.push) L.path.push(L.plats.length - 1); return p; };
    const grid = (z0, y) => { for (let i = 0; i < n; i++) L.sp.push({ x: ((i % 4) - 1.5) * 2.3 + (Math.floor(i / 4) % 2 ? 0.6 : 0), y, z: z0 - Math.floor(i / 4) * 1.9, yaw: Math.PI, cp: 0 }); };
    if (kind === 'spin') {
      L.resp = 1; P(0, -4, 12, 10, 0, { c: 1 }); L.cps.push({ x: 0, y: 0, z: -4, w: 7 }); grid(-1.2, 0);
      let z = -9; const segs = ['beam', 'ham', 'push']; for (let i = 2; i > 0; i--) { const k = Math.floor(R() * (i + 1)); [segs[i], segs[k]] = [segs[k], segs[i]]; }
      segs.forEach((s, si) => {
        z -= 2.2;
        if (s === 'beam') { P(0, z - 12, 11, 24, 0); for (let i = 0; i < 3; i++) L.obs.push({ t: 'beam', x: 0, z: z - 5 - i * 7, y: 0, len: 5.3, sp: (i % 2 ? -1 : 1) * rr(1.5, 2.1), ph: rr(0, 6.28) }); z -= 24; }
        if (s === 'ham') { P(0, z - 11, 4.8, 22, 0); for (let i = 0; i < 4; i++) L.obs.push({ t: 'ham', x: 0, z: z - 3.5 - i * 5, y: 0, top: 7.2, L: 6.3, A: 1.0, w: rr(1.6, 2.2), ph: rr(0, 6.28) }); z -= 22; }
        if (s === 'push') { P(0, z - 11, 9, 22, 0); for (let i = 0; i < 4; i++) { const sd = i % 2 ? 1 : -1; P(sd * 3.7, z - 3.5 - i * 5, 4.2, 2.4, 1.25, { th: 1.25, c: 3, push: 1, mv: { ax: 3.2, per: rr(2.8, 3.6), ph: rr(0, 6.28) } }); } z -= 22; }
        z -= 2.2; const last = si === 2, d = last ? 9 : 5; P(0, z - d / 2, last ? 12 : 10, d, 0, { c: last ? 5 : 1 });
        if (last) { L.fin = z - 2.2; L.finY = 0; } else L.cps.push({ x: 0, y: 0, z: z - d / 2, w: 6 }); z -= d;
      });
    } else if (kind === 'climb') {
      L.resp = 1; P(0, -4, 12, 10, 0, { c: 1 }); L.cps.push({ x: 0, y: 0, z: -4, w: 7 }); grid(-1.2, 0);
      let z = -9, y = 0, x = 0;
      for (let i = 1; i <= 12; i++) {
        const cp = i % 4 === 0, last = i === 12, d = last ? 9 : cp ? 6 : rr(4.4, 5.2), w = last ? 12 : cp ? 10 : rr(5.2, 6.4);
        y += cp ? 0.5 : rr(0.5, 0.9); x = cp ? 0 : clamp(x + rr(-2.6, 2.6), -3.2, 3.2); z -= rr(2.0, 2.7) + d / 2;
        const ty = R(), o = last ? { c: 5 } : cp ? { c: 1 } : ty < 0.42 ? { c: 2, mv: { ax: rr(1.8, 2.6), per: rr(5, 6.5), ph: rr(0, 6.28) } } : ty < 0.62 ? { c: 4, mv: { ay: 0.65, per: rr(3.6, 4.6), ph: rr(0, 6.28) } } : {};
        P(x, z, w, d, y, o); if (last) { L.fin = z + d / 2 - 2.2; L.finY = y; } else if (cp) L.cps.push({ x: 0, y, z, w: 6 }); z -= d / 2;
      }
    } else if (kind === 'floor') {
      const m = n > 8 ? 8 : 7, s = 2.7, T = { m, s, list: [], drop: [] }; L.tiles = T; L.camH = 9.5; L.camD = 8.5; L.sky = 0x9fb8ff;
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) T.list.push({ x: (i + 0.5 - m / 2) * s, z: (j + 0.5 - m / 2) * s });
      const ord = T.list.map((_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const k = Math.floor(R() * (i + 1)); [ord[i], ord[k]] = [ord[k], ord[i]]; }
      let t = 4; ord.forEach((ti, k) => { T.drop[ti] = t; const left = ord.length - 1 - k; t += left < 7 ? Math.max(0.55, 1.1 - (7 - left) * 0.07) : k % 3 === 2 ? Math.max(0.7, 2.3 - k * 0.04) : 0.14; }); T.end = t;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.4, r = i % 2 ? m * s * 0.2 : m * s * 0.36; L.sp.push({ x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r, yaw: a + Math.PI / 2, cp: 0 }); }
    } else if (kind === 'tilt') {
      L.disc = { ph: rr(0, 6.28), dir: R() < 0.5 ? -1 : 1 }; L.camH = 10; L.camD = 9.5; L.sky = 0xffc9a0;
      L.obs.push({ t: 'beam', x: 0, z: 0, y: 0, len: 10, sp: R() < 0.5 ? -1 : 1, ph: rr(0, 6.28), disc: 1 });
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.3; L.sp.push({ x: Math.cos(a) * 5.2, y: 0, z: Math.sin(a) * 5.2, yaw: a + Math.PI / 2, cp: 0 }); }
    } else if (kind === 'ball') {
      L.resp = 1; P(0, 0, 22, 30, 0, { c: 0 }); L.ball = { r: OB.BR }; L.camH = 9; L.camD = 10; L.sky = 0x9be0c0;
      L.cps.push({ x: 0, y: 0, z: 10, w: 12 }, { x: 0, y: 0, z: -10, w: 12 });
      for (let i = 0; i < n; i++) L.sp.push({ x: 0, y: 0, z: 0, yaw: 0, cp: 0 }); // 真的位置在 obNewRound 照队伍排
    } else { // 领奖台
      P(0, 0, 9, 9, 0, { c: 5 }); P(0, 0, 2.4, 2.4, 0.9, { c: 1, th: 0.9 }); L.camH = 3.2; L.camD = 7; L.sky = 0x1d1730; L.resp = 1; L.cps.push({ x: 0, y: 0.9, z: 0, w: 0 });
      L.sp.push({ x: 0, y: 0.9, z: 0, yaw: 0, cp: 0 }, { x: -2.6, y: 0, z: 0.6, yaw: 0.3, cp: 0 }, { x: 2.6, y: 0, z: 0.6, yaw: -0.3, cp: 0 });
    }
    return L;
  }
  function obTick(L, t) { for (const p of L.plats) { if (!p.mv) continue; const s = Math.sin(t * 6.2832 / p.mv.per + p.mv.ph), nx = p.x + (p.mv.ax || 0) * s, ny = p.y + (p.mv.ay || 0) * s, nz = p.z + (p.mv.az || 0) * s; if (L.t0 == null) { p.dx = p.dy = p.dz = 0; } else { p.dx = nx - p.cx; p.dy = ny - p.cy; p.dz = nz - p.cz; } p.cx = nx; p.cy = ny; p.cz = nz; } L.t0 = t; }
  const obDiscR = t => (t < 8 ? 10 : t < 50 ? 10 - (t - 8) / 42 * 6.8 : Math.max(0, 3.2 - (t - 50) / 10 * 3.2)); // 盘子的半径：8 秒后慢慢变小，60 秒整个没了
  const obTl = { a: 0, dx: 1, dz: 0 };
  function obTilt(L, t) { t = Math.max(0, t); const D = L.disc, th = D.ph + D.dir * (t * 0.45 + 1.1 * Math.sin(t * 0.23)); obTl.a = Math.min(0.3, 0.012 * t); obTl.dx = Math.cos(th); obTl.dz = Math.sin(th); return obTl; } // 盘子往哪边歪、歪多少（dx,dz = 低的那边）
  const obDiscY = (L, x, z, t) => { const T = obTilt(L, t); return -(x * T.dx + z * T.dz) * Math.tan(T.a); };
  const obBeamA = (o, t) => (o.disc ? (t < 6 ? o.ph : o.ph + o.sp * ((t - 6) * 1.3 + 0.014 * (t - 6) * (t - 6))) : o.ph + o.sp * t); // 转转棒现在的角度
  const obBeamW = (o, t) => (o.disc ? (t < 6 ? 0 : o.sp * (1.3 + 0.028 * (t - 6))) : o.sp);
  const obHamA = (o, t) => o.A * Math.sin(o.w * t + o.ph);
  let obGi = -1;
  function obGround(L, x, z, t, ymax) { // (x,z) 脚下最高、又不高过 ymax 的地板；没有 = -99。obGi = 哪一块
    obGi = -1;
    if (L.tiles) { const T = L.tiles, i = Math.floor(x / T.s + T.m / 2), j = Math.floor(z / T.s + T.m / 2); if (i < 0 || j < 0 || i >= T.m || j >= T.m || ymax < 0) return -99; const k = j * T.m + i; if (t >= T.drop[k]) return -99; obGi = k; return 0; }
    if (L.disc) { if (Math.hypot(x, z) > obDiscR(t)) return -99; const y = obDiscY(L, x, z, t); return y <= ymax ? y : -99; }
    let best = -99;
    for (let i = 0; i < L.plats.length; i++) { const p = L.plats[i]; let cx = p.x, cy = p.y, cz = p.z; if (p.mv) { const s = Math.sin(t * 6.2832 / p.mv.per + p.mv.ph); cx += (p.mv.ax || 0) * s; cy += (p.mv.ay || 0) * s; cz += (p.mv.az || 0) * s; } if (cy > best && cy <= ymax && Math.abs(x - cx) <= p.w / 2 + 0.12 && Math.abs(z - cz) <= p.d / 2 + 0.12) { best = cy; obGi = i; } }
    return best;
  }
  // ── 一颗布丁的身体（自己 / 电脑 都用同一套算法）──
  function obBody(sp) { return { x: sp.x, y: sp.y + 0.02, z: sp.z, vx: 0, vy: 0, vz: 0, yaw: sp.yaw || 0, gnd: 0, on: -1, st: 0, dv: 0, rc: 0, dcd: 0, imm: 0, coy: 0, cp: sp.cp || 0, fall: 0, fin: 0, out: 0, sq: 1, sqv: 0, walk: 0, roll: 0, best: sp.z, bp: 0, hits: 0, falls: 0, jumps: 0, dives: 0, bonk: 0, stp: 0, ru: 1, ft: 0, dn: 0, by: null, to: null }; }
  function obKnock(b, vx, vy, vz, st) { b.vx = vx; b.vy = vy; b.vz = vz; b.st = Math.max(b.st, st); b.dv = 0; b.rc = 0; b.gnd = 0; b.on = -1; b.imm = 0.45; b.sqv += 5; b.hits++; }
  function obRespawn(L, b) { const c = L.cps[b.cp] || L.cps[0] || { x: 0, y: 0, z: 0, w: 0 }; b.x = c.x + (Math.random() - 0.5) * c.w; b.y = c.y + 1.4; b.z = c.z + (Math.random() - 0.5) * 1.5; b.vx = b.vy = b.vz = 0; b.st = 0; b.dv = 0; b.rc = 0; b.imm = 1; b.gnd = 0; b.on = -1; b.fall = 0; b.ft = 2; }
  function obStep(L, b, inp, dt, t, others) {
    if (b.out) return;
    if (b.fall > 0) { b.fall -= dt; if (b.fall <= 0) obRespawn(L, b); return; }
    b.st = Math.max(0, b.st - dt); b.rc = Math.max(0, b.rc - dt); b.dcd = Math.max(0, b.dcd - dt); b.imm = Math.max(0, b.imm - dt); b.ft = Math.max(0, (b.ft || 0) - dt); b.coy = b.gnd ? 0.12 : Math.max(0, b.coy - dt);
    let ix = inp.x || 0, iz = inp.y || 0, m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; m = 1; } if (m < 0.12) ix = iz = m = 0;
    const free = b.st <= 0 && b.dv <= 0 && b.rc <= 0 && !b.fin;
    let tx = 0, tz = 0; if (free && m) { const sp = OB.SPD * ((b.ru || 1) + (b.ft > 0 && L.race ? 0.15 : 0)); tx = ix * sp; tz = iz * sp; b.yaw = Math.atan2(ix, iz); b.walk += dt * m; }
    if (L.disc && b.gnd) { const T = obTilt(L, t), k = T.a * OB.SLIDE; tx += T.dx * k; tz += T.dz * k; } // 盘子歪：整个人往低的那边滑
    if (b.dv > 0) { b.dv -= dt; if (b.dv <= 0) { b.dv = 0; b.rc = OB.REC; } }
    else { const acc = (b.gnd ? (free ? OB.ACC : b.rc > 0 ? 26 : 14) : b.st > 0 ? 1.5 : OB.AIR) * dt, dx = tx - b.vx, dz = tz - b.vz, dl = Math.hypot(dx, dz); if (dl <= acc) { b.vx = tx; b.vz = tz; } else { b.vx += dx / dl * acc; b.vz += dz / dl * acc; } }
    if (inp.jump && free && (b.gnd || b.coy > 0)) { b.vy = OB.JV; b.gnd = 0; b.coy = 0; b.on = -1; b.sqv += 4; b.jumps++; }
    if (inp.dive && free && b.dcd <= 0) { const dx = m ? ix : Math.sin(b.yaw), dz = m ? iz : Math.cos(b.yaw); b.vx = dx * OB.DV; b.vz = dz * OB.DV; b.yaw = Math.atan2(dx, dz); b.vy = Math.max(b.vy, b.gnd ? 3.4 : 1.2); b.gnd = 0; b.on = -1; b.dv = OB.DT; b.dcd = OB.DCD; b.hitD = 0; b.dives++; }
    b.vy -= OB.G * dt; if (b.vy < -28) b.vy = -28;
    const y0 = b.y; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;
    if (b.gnd && b.on >= 0 && !L.tiles && L.plats[b.on] && L.plats[b.on].mv) { const p = L.plats[b.on]; b.x += p.dx; b.z += p.dz; } // 站在会动的平台上：跟着走
    for (const p of L.plats) { // 撞到平台的侧面（比你高超过半步）：推出来
      if (b.y >= p.cy - 0.45 || b.y + 0.9 <= p.cy - p.th) continue; const px = b.x - p.cx, pz = b.z - p.cz, hx = p.w / 2 + OB.R * 0.8, hz = p.d / 2 + OB.R * 0.8; if (Math.abs(px) >= hx || Math.abs(pz) >= hz) continue;
      const ox = hx - Math.abs(px), oz = hz - Math.abs(pz);
      if (ox < oz) { b.x += px < 0 ? -ox : ox; if (p.push) { const pv = p.dx / Math.max(dt, 0.008); if (pv * px > 0 && Math.abs(b.vx) < Math.abs(pv)) b.vx = pv; } else if (b.vx * px < 0) b.vx = 0; } else { b.z += pz < 0 ? -oz : oz; if (b.vz * pz < 0) b.vz = 0; }
    }
    const gy = obGround(L, b.x, b.z, t, Math.max(y0, b.y) + 0.45);
    if (gy > -90 && b.vy <= 0.01 && b.y <= gy + (b.gnd ? 0.35 : 0)) { if (!b.gnd) b.sqv -= Math.min(7, -b.vy * 0.5); b.y = gy; b.vy = 0; b.gnd = 1; b.on = obGi; if (b.z < b.best) b.best = b.z; } else { b.gnd = 0; b.on = -1; }
    for (const o of L.obs) {
      if (b.imm > 0) break;
      if (o.t === 'beam') { // 转转棒：离地 0.13–0.62，跳起来就过
        const w = obBeamW(o, t); if (Math.abs(w) < 0.1) continue; const len = o.disc ? obDiscR(t) : o.len, rel = b.y - (o.disc ? obDiscY(L, b.x, b.z, t) : o.y); if (rel > 0.62 || rel < -0.7) continue;
        const a = obBeamA(o, t), ux = Math.sin(a), uz = Math.cos(a), px = b.x - o.x, pz = b.z - o.z, al = px * ux + pz * uz, pr = px * uz - pz * ux; if (Math.abs(al) > len || Math.abs(pr) > 0.5) continue;
        const sp = clamp(Math.abs(al * w) * 1.15, 4.5, 11), sg = al * w >= 0 ? 1 : -1; obKnock(b, uz * sg * sp, 5.2, -ux * sg * sp, 0.7);
      } else if (o.t === 'ham') { // 大锤：左右甩
        const a = obHamA(o, t), hx = o.x + o.L * Math.sin(a), hy = o.y + o.top - o.L * Math.cos(a); if (Math.hypot(b.x - hx, b.y + 0.5 - hy, b.z - o.z) > 0.95 + OB.R) continue;
        const va = o.A * o.w * Math.cos(o.w * t + o.ph) * o.L, sg = Math.abs(va) > 0.5 ? Math.sign(va) : Math.sign(b.x - hx) || 1; obKnock(b, sg * clamp(Math.abs(va) * 1.1, 6, 12), 5.6, (b.z - o.z) * 2, 0.9);
      }
    }
    b.bp = 0;
    if (L.ball && ob && ob.ball) { // 大球：挡住你；你往它走 = 在推（力气 bp 给房主算球）
      const B = ob.ball, dx = b.x - B.x, dz = b.z - B.z, d = Math.hypot(dx, dz) || 0.01, min = B.r * 0.94 + OB.R;
      if (d < min && b.y < B.r * 1.3) { const nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz; b.x = B.x + nx * min; b.z = B.z + nz * min; if (free && m) b.bp = Math.max(0, -(ix * nx + iz * nz)); if (b.dv > 0 && vn < 0) b.bp = 2.2; if (vn < 0) { b.vx -= nx * vn; b.vz -= nz * vn; } } // 摇杆往球推 = 出力；扑上去 = 大力撞一下
    }
    if (others) for (const o of others) { // 布丁撞布丁：互相挤开；被「扑」到的会飞出去
      if (o === b || o.out || o.hide || o.fall > 0) continue; const dx = b.x - o.x, dz = b.z - o.z, d2 = dx * dx + dz * dz, dy = b.y - o.y;
      if (!b.gnd && b.vy < -1.5 && b.st <= 0 && b.dv <= 0 && dy > 0.5 && dy < 1.25 && d2 < 0.5) { b.vy = 10.4; b.sqv += 6; b.stp++; b.to = o.id; o.sqv = (o.sqv || 0) - 8; continue; } /* 踩到别人头上：弹高高 */
      if (d2 > 4 * OB.R * OB.R || Math.abs(dy) > 0.9) continue;
      const d = Math.sqrt(d2) || 0.01, nx = dx / d, nz = dz / d, ov = 2 * OB.R - d; b.x += nx * ov * 0.5; b.z += nz * ov * 0.5;
      if (o.dv > 0 && b.imm <= 0 && b.dv <= 0 && !b.fin) { obKnock(b, Math.sin(o.yaw) * 6.5 + nx * 1.5, 4.3, Math.cos(o.yaw) * 6.5 + nz * 1.5, 0.55); b.imm = 0.9; b.by = o.id; }
      else if (b.dv > 0 && !b.hitD) { b.hitD = 1; b.bonk++; b.to = o.id; b.vx *= 0.35; b.vz *= 0.35; }
    }
    if (L.race && b.gnd) while (b.cp + 1 < L.cps.length && b.z <= L.cps[b.cp + 1].z + 2.2 && Math.abs(b.y - L.cps[b.cp + 1].y) < 1.2) b.cp++;
    if (L.fin != null && !b.fin && b.gnd && b.z <= L.fin && b.y >= L.finY - 0.6) b.fin = 1;
    if (b.y < L.kill) { if (L.resp) { b.fall = 0.45; b.falls++; } else b.out = 1; }
    b.sqv += (1 - b.sq) * 170 * dt; b.sqv *= Math.exp(-9 * dt); b.sq = clamp(b.sq + b.sqv * dt, 0.55, 1.5);
    if (b.st > 0) b.roll += dt * 11; else b.roll = 0;
  }
  // ── 喊话、记仇、番茄、跳舞 ──
  const obSay = (h, ms, lv) => { const now = performance.now(), n = ob.note; if (n && n.t > now && n.lv > (lv || 0)) return; ob.note = { h, t: now + (ms || 1400), lv: lv || 0 }; };
  const obPop = (x, y, z, e, s) => { const P = ob.pops; if (!P) return; if (P.length > 7) P.shift(); P.push({ x, y, z, e, s: s || 26, t: performance.now() }); };
  const obNm = id => { const n = pname(id); return esc(n.length > 6 ? n.slice(0, 6) + '…' : n); };
  const obPlay = (G, id) => G.alive.includes(id) && !G.q.includes(id) && !G.x.includes(id); // 这一关还在跑
  function obBumpSay(id, m) { // 我撞到 / 踩到 / 丢中别人
    const back = ob.foe === id; if (back) ob.foe = null; obSay(back ? `😎 报仇成功！${m} ${obNm(id)}` : `😈 你${m} ${obNm(id)} 了！`, 1500, back ? 2 : 1); if (back) sfx.big();
  }
  function obFoeSay(id, m) { if (!id || id === me.id) return; ob.foe = id; obSay(`😡 ${obNm(id)} ${m}你！报仇去`, 1700, 1); }
  function obCanTom(G) { return G.ids.includes(me.id) && !obPlay(G, me.id) && !!ob.spec; }
  function obThrow(G, by, to) { // 丢番茄：瞄准他 0.8 秒后会在的地方，1 秒后落地
    const p = obOf(to); if (!p || p.out || p.hide || p.fall > 0) return false; const vx = p.tx != null ? p.nvx || 0 : p.vx || 0, vz = p.tx != null ? p.nvz || 0 : p.vz || 0, x = p.x + clamp(vx, -7, 7) * 0.8, z = p.z + clamp(vz, -7, 7) * 0.8, gy = obGround(ob.L, x, z, Math.max(0, obEl(G)) + 0.9, p.y + 2);
    const m = { t: 'obr', r: G.round, by, to, x: obNum(x, 2), y: obNum(gy > -90 ? gy : p.y, 2), z: obNum(z, 2) }; obTom(m); obNow(m); return true;
  }
  function obTom(m) { ob.toms.push({ ...m, t: performance.now() }); if (ob.toms.length > 6) ob.toms.shift(); if (m.to === me.id) { obSay(`🍅 ${obNm(m.by)} 丢你！快闪开`, 1000, 2); sfx.whoosh(); } }
  function obTomStep(G, now) { // 落地：每台手机只管自己的人（房主管电脑）
    for (const a of ob.toms) { if (a.hit || now - a.t < OB.TF) continue; a.hit = 1; obPop(a.x, a.y + 0.3, a.z, '💥', 34); let got = 0;
      for (const b of ob.all) { if (b.out || b.hide || b.fall > 0 || b.fin || Math.hypot(b.x - a.x, b.z - a.z) > 1.25 || Math.abs(b.y - a.y) > 1.1) continue; const mine = b === ob.me || (role === 'host' && ob.bots[b.id] === b); if (b.id === a.to) got = 1;
        if (mine && b.imm <= 0) { const s = obHash(a.x * 7 + a.z) * 6.28; obKnock(b, Math.sin(s) * 3, 4.4, Math.cos(s) * 3, 0.5); b.imm = 2; b.by = a.by; } }
      if (got) { const S = obSt(a.by); S.tom = (S.tom || 0) + 1; } if (a.by === me.id) { if (got) obBumpSay(a.to, '丢中'); else obSay('🍅 差一点！', 900); } if (a.to === me.id && !got) { obSay('😏 闪开了！', 900, 1); sfx.ok(); } }
    if (ob.toms.length && now - ob.toms[0].t > OB.TF + 200) ob.toms.shift();
  }
  const obHash = v => { const s = Math.sin(v * 127.1) * 43758.5; return s - Math.floor(s); };
  function obBotTom(G, now, el) { // 被淘汰的电脑也会丢：赛跑丢第一名（后面的人有机会追），别的关随便丢一个。整场最多 10 秒一颗
    if (el < 6 || now < (ob.btT || 0)) return; ob.btT = now + (G.lv === 'easy' ? 16000 : 10000) + Math.random() * 5000;
    const L = ob.L, by = G.ids.filter(id => isBot(id) && !obPlay(G, id)), to = G.alive.filter(id => obPlay(G, id) && obOf(id)); if (!by.length || to.length < 2) return;
    const a = L.race ? to.sort((p, q) => obOf(p).z - obOf(q).z)[0] : to[Math.floor(Math.random() * to.length)]; obThrow(G, by[Math.floor(Math.random() * by.length)], a);
  }
  const obSt = id => ob.st[id] || (ob.st[id] = {});
  function obTally(G) { for (const b of ob.all) { if (!b.id) continue; const s = obSt(b.id), k = 'r' + G.round, a = s[k] || (s[k] = [0, 0, 0, 0]); a[0] = Math.max(a[0], b.hits || 0); a[1] = Math.max(a[1], b.falls || 0); a[2] = Math.max(a[2], b.bonk || 0); a[3] = Math.max(a[3], b.stp || 0); } }
  function obFunL(G, rank) { // 结束每个人一句
    const sum = i => id => { const s = (ob && ob.st[id]) || {}; let n = 0; for (const k in s) if (k[0] === 'r') n += s[k][i]; return n; };
    return rcFun(rank, [[sum(3), 2, (id, n) => `🦶 踩头王：踩了 ${n} 次别人的头`], [sum(2), 2, (id, n) => `😈 撞人王：扑到 ${n} 个人`], [id => ((ob && ob.st[id]) || {}).tom, 1, (id, n) => `🍅 番茄神射手：丢中 ${n} 次`], [sum(0), 4, (id, n) => `🥊 人肉沙包：被打飞 ${n} 次`], [sum(1), 3, (id, n) => `🏊 跳水冠军：掉下去 ${n} 次`]],
      (id, i) => (i === 0 ? '🍮 布丁一点都没散' : i === rank.length - 1 ? '🚪 才刚来就走了' : ['😮‍💨 差一点点就戴皇冠', '🍮 抖得最好看', '👀 看别人摔看得很开心', '🐢 慢慢来，比较快', '🥄 差点被吃掉', '🧊 冰箱里待太久', '😴 好像还没睡醒', '🍯 焦糖流光了'][(i + G.seed) % 8]));
  }
  // ── 电脑（房主的手机算）：往目标走；前面是空的就跳 / 等；转转棒快到就跳；大锤在前面就等一下；偶尔扑人 ──
  function obBot(L, b, t, dt, G, id, all) {
    const inp = ob.binp; inp.x = inp.y = inp.jump = inp.dive = 0;
    if (b.st > 0 || b.fin || b.out || b.fall > 0 || b.rc > 0 || b.dv > 0) return inp;
    if (t > (b.ct || 0)) { b.ct = t + 1.3; b.cl = Math.random() < (1 - b.sk) * 0.5; } // 有时候会「没在看」：机关照撞（比较好笑，也让人追得上）
    b.th = (b.th || 0) - dt; let gx = b.gx || 0, gz = b.gz || 0;
    if (L.race) {
      const path = L.path; if (b.gnd && b.on >= 0) { const k = path.indexOf(b.on); if (k >= 0) { if (k !== b.pi) b.pz = t + Math.random() * (1 - b.sk) * 1.6; b.pi = k; } } // 刚到新的平台：先看一下（像人）
      const pi = b.pi || 0, np = L.plats[path[Math.min(path.length - 1, pi + 1)]], cur = L.plats[path[pi]];
      if (pi >= path.length - 1) { gx = np.cx + b.lane * 3; gz = L.fin - 3; } else { gx = np.cx + b.lane * Math.min(np.w, cur.w) * 0.3; gz = np.cz + np.d / 2 - 1; }
    } else if (L.tiles) {
      if (b.th <= 0) { b.th = 0.2 + (1 - b.sk) * 0.8 + Math.random() * 0.2; const T = L.tiles; let bs = -1e9, bk = -1;
        for (let k = 0; k < T.list.length; k++) { const left = T.drop[k] - t; if (left < 0.8) continue; const q = T.list[k], d = Math.hypot(q.x - b.x, q.z - b.z); if (d > T.s * 2.7) continue; const sc = Math.min(left, 7) - d * 0.6 + (k === b.tk ? 0.9 : 0) + Math.random() * 0.6; if (sc > bs) { bs = sc; bk = k; } }
        if (bk >= 0) { if (bk !== b.tk) { b.ox = (Math.random() - 0.5) * 1.2; b.oz = (Math.random() - 0.5) * 1.2; } b.tk = bk; b.gx = T.list[bk].x + (b.ox || 0); b.gz = T.list[bk].z + (b.oz || 0); } }
      gx = b.gx || 0; gz = b.gz || 0;
    } else if (L.disc) {
      const T = obTilt(L, t), r = obDiscR(t), k = Math.min(2.6, r * 0.45); gx = -T.dx * r * 0.4 + b.lane * k; gz = -T.dz * r * 0.4 + (b.lane2 || 0) * k;
    } else if (L.ball) {
      const B = ob.ball, sg = G.team && G.team[id] === 1 ? -1 : 1; // 红队在 +z 那边，往 -z 推
      if (Math.sin(t * (0.8 + 0.3 * b.lane2) + b.lane * 5) > 0.5) { gx = b.x; gz = B.z + sg * (B.r + 2.6); } // 推累了：退后喘一下（两队力气才会有高有低）
      else if ((b.z - B.z) * sg > B.r * 0.5) { gx = B.x + (b.x - B.x) * 0.3; gz = B.z - sg * 4; if (b.bp > 0 && Math.random() < dt * 0.5) inp.dive = 1; } else { const sd = b.x >= B.x ? 1 : -1; gx = B.x + sd * (B.r + 1.5); gz = B.z + sg * (B.r + 1.6); }
    }
    let dx = gx - b.x, dz = gz - b.z; const d = Math.hypot(dx, dz), stay = (d < 0.4 && !L.race) || (L.race && t < (b.pz || 0)); dx /= d || 1; dz /= d || 1; if (!stay) { inp.x = dx * b.spd; inp.y = dz * b.spd; }
    if (!b.gnd) return inp;
    const gA = obGround(L, b.x + dx * 0.95, b.z + dz * 0.95, t + 0.08, b.y + 1.45);
    if (stay) { /* 站着：只管机关 */ } else if (gA < b.y - 1) { // 前面是空的：看跳不跳得过去
      let ok = 0; for (const r of [2.6, 3.5]) if (obGround(L, b.x + dx * r, b.z + dz * r, t + 0.3, b.y + 1.3) > -90) { ok = 1; break; }
      if (ok && !L.disc) inp.jump = 1; else if (L.race && (b.wt = (b.wt || 0) + dt) > 2.4) { inp.jump = 1; b.wt = 0; } else { inp.x = inp.y = 0; b.th = 0; }
    } else { b.wt = 0; if (gA > b.y + 0.48) inp.jump = 1; }
    if (!b.cl) for (const o of L.obs) {
      if (o.t === 'beam') { const w = obBeamW(o, t); if (Math.abs(w) < 0.1) continue; const len = o.disc ? obDiscR(t) : o.len, px = b.x - o.x, pz = b.z - o.z; if (Math.hypot(px, pz) > len + 0.4) continue;
        const pa = Math.atan2(px, pz), a = obBeamA(o, t); for (const k of [0, Math.PI]) { let da = (pa - a - k) * Math.sign(w); da = ((da % 6.2832) + 6.2832) % 6.2832; const th = da / Math.abs(w); if (th > 0.2 && th < 0.42 && t > (b.bj || 0)) { b.bj = t + 0.45; inp.jump = 1; } }
      } else if (o.t === 'ham' && dz < -0.3 && o.z < b.z - 1.5 && o.z > b.z - 3.4) { for (const k of [0.1, 0.3, 0.5]) if (Math.abs(o.x + o.L * Math.sin(obHamA(o, t + k)) - b.x) < 1.7) { inp.x = inp.y = 0; break; } }
    }
    if (b.dcd <= 0 && all && t > 4 && Math.random() < dt * (L.race ? 0.35 : 0.7)) for (const o of all) { if (o === b || o.out || o.hide || o.fin || (L.ball && G.team && G.team[o.id] === G.team[id])) continue; const ex = o.x - b.x, ez = o.z - b.z, ed = Math.hypot(ex, ez); if (ed < 1.8 && ed > 0.3 && (ex * dx + ez * dz) / ed > 0.7 && Math.abs(o.y - b.y) < 0.6) { inp.dive = 1; break; } }
    return inp;
  }
  // ── 每一关开始 ──
  const obOf = id => (!ob ? null : id === me.id && ob.me ? ob.me : ob.bots[id] || ob.pos[id] || null);
  function obBotNew(G, b, id) { const lv = G.lv === 'easy' ? [0.35, 0.7, 0.76, 0.9] : G.lv === 'hard' ? [0.78, 0.98, 0.93, 1] : [0.5, 0.92, 0.84, 0.97]; return { ...b, id, sk: lv[0] + Math.random() * (lv[1] - lv[0]), spd: lv[2] + Math.random() * (lv[3] - lv[2]), lane: (Math.random() < 0.5 ? -1 : 1) * (0.67 + Math.random() * 0.33), lane2: Math.random() * 2 - 1, th: Math.random() * 0.4 }; }
  function obHostSwap(G) { // 房主换人：新房主接手电脑（从大家看到的位置接着跑），旧房主改成听新房主的
    const L = ob.L, now = performance.now();
    if (role === 'host') for (const id of G.alive) {
      const p = isBot(id) && !ob.bots[id] && ob.pos[id]; if (!p) continue; delete ob.pos[id];
      const b = obBotNew(G, { ...obBody(p), yaw: p.yaw, best: p.z, cp: 0 }, id); if (L.race) while (b.cp + 1 < L.cps.length && b.z <= L.cps[b.cp + 1].z + 2.2) b.cp++;
      b.fin = p.fin || G.q.includes(id) ? 1 : 0; b.out = G.x.includes(id) || (p.hide && !L.resp) ? 1 : 0; if (p.hide && L.resp) b.fall = 0.45; ob.bots[id] = b;
    } else { for (const id in ob.bots) { const b = ob.bots[id]; ob.pos[id] = { ...b, tx: null, nt: now, hide: b.out }; delete ob.bots[id]; } ob.pend = { q: [], x: [] }; ob.force = 0; ob.bw = null; }
  }
  function obNewRound(G) {
    const over = G.ph === 'over', ids = over ? (G.rank || []).slice(0, 3) : G.alive, L = obLevel(over ? 'pod' : G.kind, G.seed + (over ? 99 : G.round) * 7919, ids.length), now = performance.now();
    Object.assign(ob, { round: over ? 'over' : G.round, L, off: 0, offN: 0, me: null, bots: {}, pos: {}, pend: { q: [], x: [] }, force: 0, bw: null, repT: 0, spec: false, watch: null, seenQ: 0, seenX: 0, cam: null, finAt: 0, feed: [], feedDirty: 1, dirty3: 1, msgH: null, sayH: null, note: null, pops: [], toms: [], jT: 0, dT: 0, tomT: 0, btT: 0, lastSay: 0, danced: 0, shk: 0, ball: L.ball ? { x: 0, z: 0, vx: 0, vz: 0, r: OB.BR, rx: 0, rz: 0, tx: null } : null });
    obTick(L, 0); L.t0 = null;
    if (L.ball) { const cnt = [0, 0]; ids.forEach((id, i) => { const tm = G.team && G.team[id] === 1 ? 1 : 0, k = cnt[tm]++, n = ids.filter(q => (G.team && G.team[q] === 1 ? 1 : 0) === tm).length; L.sp[i] = { x: (k - (n - 1) / 2) * 2.4, y: 0, z: tm ? -7 : 7, yaw: tm ? 0 : Math.PI, cp: tm }; }); }
    ids.forEach((id, i) => {
      const sp = L.sp[i] || { x: 0, y: 0, z: 0 };
      if (over) ob.bots[id] = { ...obBody(sp), id };
      else if (id === me.id) ob.me = { ...obBody(sp), id };
      else if (isBot(id) && role === 'host') ob.bots[id] = obBotNew(G, obBody(sp), id);
      else ob.pos[id] = { ...obBody(sp), id, tx: null, nt: now };
    });
    const o = over ? null : rel.get('rush:' + ob.key + ':' + G.round); // 重开网页：我（和房主的电脑、大球）从刚才的地方接着，不回起点
    if (o) { if (ob.me && o.m) Object.assign(ob.me, o.m); for (const id in ob.bots) if (o.b[id]) Object.assign(ob.bots[id], o.b[id]); if (ob.ball && o.o) Object.assign(ob.ball, o.o); }
    if (!over) for (const b of [ob.me, ...Object.values(ob.bots)]) if (b) { if (G.q.includes(b.id)) b.fin = 1; if (G.x.includes(b.id)) b.out = 1; } // 已经过关 / 掉了的：重开还是一样
    const f = $('#obFeed'); if (f) f.innerHTML = '';
  }
  const obPack = b => ({ x: b.x, y: b.y, z: b.z, yaw: b.yaw, cp: b.cp, best: b.best, fin: b.fin, out: b.out, fall: b.fall, hits: b.hits, falls: b.falls, ...(b.sk != null ? { sk: b.sk, spd: b.spd, lane: b.lane, lane2: b.lane2 } : {}) }); // 只存位置和进度：performance 的时间重开就从零算，不可以存
  const obKeep = () => ({ m: ob.me && obPack(ob.me), b: Object.fromEntries(Object.entries(ob.bots).map(([id, b]) => [id, obPack(b)])), o: ob.ball && { x: ob.ball.x, z: ob.ball.z, vx: ob.ball.vx, vz: ob.ball.vz } });
  // ── 网络：位置消息、别人的插值、球 ──
  const obMsg = (id, b, G) => ({ t: 'obm', id, r: G.round, x: obNum(b.x, 2), y: obNum(b.y, 2), z: obNum(b.z, 2), w: obNum(b.yaw, 2), s: (b.dv > 0 ? 1 : 0) | (b.st > 0 ? 2 : 0) | (b.out || b.fall > 0 ? 4 : 0) | (b.fin ? 8 : 0) | ((b.dn || 0) << 4), ...(b.hits || b.falls || b.bonk || b.stp ? { c: [b.hits, b.falls, b.bonk, b.stp] } : {}), ...(b.bp > 0 ? { p: obNum(b.bp, 1) } : {}) });
  function obNet(p, m) { // 别人的位置：记下要去哪里和速度，画的时候顺顺地追过去
    const now = performance.now(), dtn = Math.min(0.4, Math.max(0.03, (now - (p.nt || now - 80)) / 1000));
    if (p.tx != null && Math.hypot(m.x - p.tx, m.y - p.ty, m.z - p.tz) < 9) { p.nvx = (m.x - p.tx) / dtn; p.nvy = (m.y - p.ty) / dtn; p.nvz = (m.z - p.tz) / dtn; } else { p.nvx = p.nvy = p.nvz = 0; p.x = m.x; p.y = m.y; p.z = m.z; }
    p.tx = m.x; p.ty = m.y; p.tz = m.z; p.nt = now; p.yaw = m.w; p.dv = m.s & 1 ? 0.2 : 0; p.st = m.s & 2 ? 0.2 : 0; p.hide = m.s & 4 ? 1 : 0; p.fin = m.s & 8 ? 1 : 0; p.dn = (m.s >> 4) & 3; p.bp = m.p || 0; if (Array.isArray(m.c)) { p.hits = +m.c[0] || 0; p.falls = +m.c[1] || 0; p.bonk = +m.c[2] || 0; p.stp = +m.c[3] || 0; }
  }
  function obSmooth(dt, now) {
    for (const id in ob.pos) { const p = ob.pos[id]; if (p.tx == null) continue; const age = Math.min(0.12, (now - p.nt) / 1000), k = Math.min(1, dt * 14), ox = p.x, oz = p.z;
      p.x += (p.tx + (p.nvx || 0) * age - p.x) * k; p.y += (p.ty + (p.nvy || 0) * age - p.y) * k; p.z += (p.tz + (p.nvz || 0) * age - p.z) * k; p.walk += Math.min(0.06, Math.hypot(p.x - ox, p.z - oz) / OB.SPD); p.sqv = (p.sqv || 0) + (1 - p.sq) * 170 * dt; p.sqv *= Math.exp(-9 * dt); p.sq = clamp(p.sq + p.sqv * dt, 0.55, 1.5); if (p.st > 0) p.roll += dt * 11; else p.roll = 0; }
    const B = ob.ball; if (B) { if (role !== 'host' && B.tx != null) { const age = Math.min(0.15, (now - B.nt) / 1000), k = Math.min(1, dt * 12); B.x += (B.tx + B.vx * age - B.x) * k; B.z += (B.tz + B.vz * age - B.z) * k; } B.rx += B.vz * dt / B.r; B.rz -= B.vx * dt / B.r; }
  }
  function obBallStep(G, dt, all, now) { // 房主：球被大家推
    const B = ob.ball; let ax = 0, az = 0;
    for (const b of all) { if (!(b.bp > 0) || b.out || b.hide) continue; const dx = B.x - b.x, dz = B.z - b.z, d = Math.hypot(dx, dz) || 1; if (d > B.r + OB.R + 0.6) continue; ax += dx / d * b.bp; az += dz / d * b.bp; }
    B.vx += ax * 3.4 * dt; B.vz += az * 3.4 * dt; const k = Math.exp(-1.2 * dt); B.vx *= k; B.vz *= k; const sp = Math.hypot(B.vx, B.vz); if (sp > 5.5) { B.vx *= 5.5 / sp; B.vz *= 5.5 / sp; }
    B.x += B.vx * dt; B.z += B.vz * dt; const lim = 11 - B.r; if (B.x > lim) { B.x = lim; B.vx = -Math.abs(B.vx) * 0.5; } if (B.x < -lim) { B.x = -lim; B.vx = Math.abs(B.vx) * 0.5; }
    if (ob.bw == null && Math.abs(B.z) > 14) ob.bw = B.z < 0 ? 0 : 1; // 过了 -z 的底线 = 红队赢
    if (now - (B.sent || 0) > 100) { B.sent = now; obSend({ t: 'obs', r: G.round, x: obNum(B.x, 2), z: obNum(B.z, 2), vx: obNum(B.vx, 2), vz: obNum(B.vz, 2) }); }
  }
  // ── 房主：记谁过关 / 谁掉了，够了就结算这一关 ──
  function obCheck(st, prog, force) {
    const g = st.g, K = OB_K[g.kind], al = g.alive; let qual, lose;
    if (K.team) { if (g.bw == null) return false; qual = al.filter(id => g.team[id] === g.bw); lose = al.filter(id => g.team[id] !== g.bw); }
    else if (K.race) { if (g.q.length < g.need && !force) return false; qual = g.q.slice(0, g.need); lose = al.filter(id => !qual.includes(id)).sort((a, b) => (prog[b] || 0) - (prog[a] || 0)); while (qual.length < g.need && lose.length) qual.push(lose.shift()); } // 时间到：照跑到哪里补满
    else { const left = al.filter(id => !g.x.includes(id)); if (left.length > g.need && !force) return false; qual = left.slice(0, g.need); lose = left.slice(g.need).concat(g.x.slice().reverse()); while (qual.length < g.need && lose.length) qual.push(lose.shift()); } // 一起掉下去：比较晚掉的算过关
    const base = qual.length; lose.forEach((id, i) => { g.out[id] = { r: g.round, n: base + i + 1 }; });
    g.hist.push({ k: g.kind, q: qual, x: lose });
    if (g.round >= 3 || qual.length <= 1) { g.ph = 'over'; g.win = qual[0] || null; const rest = g.ids.filter(id => !qual.includes(id)).sort((a, b) => (g.out[a] ? g.out[a].n : 99) - (g.out[b] ? g.out[b].n : 99)); g.rank = [...qual, ...rest]; try { g.fun = obFunL(g, g.rank); } catch {} award(st, g.rank); return true; }
    g.round++; g.kind = g.kinds[g.round - 1]; g.alive = qual; g.need = g.round >= 3 ? 1 : Math.max(1, Math.ceil(qual.length / 2)); g.q = []; g.x = []; g.bw = null; g.team = null;
    if (OB_K[g.kind].team) {
      if (qual.length % 2 || qual.length < 4) g.kind = g.kinds[g.round - 1] = ['floor', 'tilt', 'spin', 'climb'].find(k => !g.kinds.includes(k)); // 人数是单的：不能分两队，换一种关
      else { const o = [...shuffle(qual.filter(id => !isBot(id))), ...shuffle(qual.filter(id => isBot(id)))]; g.team = {}; o.forEach((id, i) => (g.team[id] = i % 2)); }
    }
    return true;
  }
  function obFlush(G) {
    const pd = ob.pend, force = ob.force, bw = ob.bw; if (ob.saving || (!pd.q.length && !pd.x.length && !force && bw == null)) return;
    const q = pd.q.splice(0), x = pd.x.splice(0), rd = G.round, prog = {}; G.alive.forEach(id => { const b = obOf(id); prog[id] = b ? -(b.best != null && b.best < b.z ? b.best : b.z) : 0; });
    ob.saving = 1; const done = () => { if (ob) ob.saving = 0; };
    obSave(st => { const g = st.g; if (!g || st.game !== 'rush' || g.ph !== 'play' || g.round !== rd) return false; let ch = 0;
      for (const id of q) if (g.alive.includes(id) && !g.q.includes(id) && !g.x.includes(id)) { g.q.push(id); ch = 1; }
      for (const id of x) if (g.alive.includes(id) && !g.x.includes(id) && !g.q.includes(id)) { g.x.push(id); ch = 1; }
      if (bw != null && g.bw == null && OB_K[g.kind].team) { g.bw = bw; ch = 1; }
      if (obCheck(st, prog, force)) ch = 1; if (!ch) return false; }).then(done, done);
  }
  function obFeed(h, mine) { ob.feed.push({ h, t: performance.now(), me: mine ? 1 : 0 }); if (ob.feed.length > 3) ob.feed.shift(); ob.feedDirty = 1; }
  // ── 开局 / 收场 ──
  function obStop() { if (!ob) return; cancelAnimationFrame(ob.raf); window.removeEventListener('keydown', ob.kd); window.removeEventListener('keyup', ob.ku); window.removeEventListener('pointerup', ob.pu); window.removeEventListener('pointercancel', ob.pu); if (ob.r3) { obWhoOff(ob.r3); try { ob.r3.renderer.dispose(); ob.r3.renderer.domElement.remove(); } catch {} } ob = null; }
  function obSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (ob && ob.key === key) return ob; obStop();
    ob = { key, round: 0, flip: 1, canvas: document.createElement('canvas'), keys: {}, joy: null, jq: 0, dq: 0, last: performance.now(), sent: 0, hud: 0, kt: 0, tOff: 0, saving: 0, all: [], inp: { x: 0, y: 0, jump: 0, dive: 0 }, binp: { x: 0, y: 0, jump: 0, dive: 0 }, zero: { x: 0, y: 0, jump: 0, dive: 0 }, botsOff: 0, st: {}, foe: null, hd: {}, note: null, pops: [], toms: [] };
    ob.canvas.className = 'ob2d'; obNewRound(g);
    ob.kd = e => { const k = (e.key || '').toLowerCase(); if ('wasd'.includes(k) && k.length === 1 || k.startsWith('arrow')) { ob.keys[k] = 1; if (k.startsWith('arrow')) e.preventDefault(); } if (e.repeat) return; if (k === ' ') { e.preventDefault(); ob.jq = 1; } if (k === 'shift' || k === 'j' || k === 'e') ob.dq = 1; };
    ob.ku = e => { delete ob.keys[(e.key || '').toLowerCase()]; };
    ob.pu = e => { if (!ob) return; if (ob.joyPid === e.pointerId) { ob.joy = null; ob.joyPid = null; const j = $('#obJoy'), kn = $('#obKnob'); if (j) j.classList.remove('on'); if (kn) kn.style.transform = ''; } }; // 重画时按钮会被换掉：手指放开一律在 window 收
    window.addEventListener('keydown', ob.kd); window.addEventListener('keyup', ob.ku); window.addEventListener('pointerup', ob.pu); window.addEventListener('pointercancel', ob.pu);
    const loop = () => { if (!ob || ob.key !== key) return; obFrame(); ob.raf = requestAnimationFrame(loop); }; ob.raf = requestAnimationFrame(loop);
    if (!window.__obNo3d) cmLoad3().then(ok => { if (ob && ob.key === key) { if (ok) ob3Init(); else ob.no3d = 1; } }); else ob.no3d = 1; // 3D 慢慢载，载好之前先画 2D
    return ob;
  }
  const obLive = () => { const G = obG(); return !!(G && ob && G.ph === 'play' && ob.round === G.round && obEl(G) >= 0); };
  function obWatchNext(d) { const G = obG(); if (!G || !ob) return; const c = obCands(G); if (!c.length) return; const i = c.indexOf(ob.watch); ob.watch = c[((i < 0 ? 0 : i + d) + c.length) % c.length]; sfx.tap(); }
  function obCands(G) { let c = G.alive.filter(id => id !== me.id && !G.q.includes(id) && !G.x.includes(id) && obOf(id) && !obOf(id).out && !obOf(id).fin); if (!c.length) c = G.alive.filter(id => id !== me.id && obOf(id)); return c; }
  function obCheer(e) { if (obLocal()) fx.emoji(e, me.name, pcolor(me.id)); else sendEmoji(e); }
  // ── 每一格 ──
  function obFrame() {
    const G = obG(); if (!G || !ob) return;
    const now = performance.now(), real = Math.min(0.1, (now - ob.last) / 1000), ns = real > 0.05 ? 2 : 1, dt = real / ns; ob.last = now; // 帧数低（10–20 帧）：一格算两小步，人不会变慢动作、也不会穿过机关
    const over = G.ph === 'over'; if (ob.round !== (over ? 'over' : G.round)) obNewRound(G);
    const L = ob.L, el = over ? fx.t('obOver:' + G.seed) / 1000 : obEl(G), t = el, run = !over && el >= 0, m = ob.me, host = role === 'host';
    obTick(L, t - dt * (ns - 1));
    if (!over && el < 0) { const n = Math.ceil(-el); if (n <= 3 && fx.once('obc:' + obKey(G) + ':' + n)) sfx.tick(); }
    if (run && fx.once('obgo:' + obKey(G))) sfx.go();
    obSmooth(real, now);
    if (!over && ob.hs !== role) { ob.hs = role; obHostSwap(G); }
    if (run && !obLocal(G)) rel.put('rush:' + ob.key + ':' + G.round, obKeep);
    const all = ob.all; all.length = 0; if (m) all.push(m); for (const id in ob.bots) all.push(ob.bots[id]); for (const id in ob.pos) all.push(ob.pos[id]);
    if (over) { let i = 0; for (const id in ob.bots) { const inp = ob.binp; inp.x = inp.y = inp.dive = 0; inp.jump = i === 0 || Math.random() < 0.015 ? 1 : 0; obStep(L, ob.bots[id], inp, real, t, null); i++; } }
    else {
      if (m) { // 我：自己的手机马上算
        const inp = ob.inp, kd = ob.keys; let jx = (kd.d || kd.arrowright ? 1 : 0) - (kd.a || kd.arrowleft ? 1 : 0), jy = (kd.s || kd.arrowdown ? 1 : 0) - (kd.w || kd.arrowup ? 1 : 0); if (ob.joy) { jx = ob.joy.x; jy = ob.joy.y; }
        inp.x = run ? jx * ob.flip : 0; inp.y = run ? jy * ob.flip : 0; if (!run && el < -0.35 && (ob.jq || ob.dq)) { m.dn = (m.dn % 3) + 1; ob.sent = 0; sfx.pop(); if (!ob.danced) { ob.danced = 1; obSay('🕺 跳起来！', 1200); } } if (run) m.dn = 0;
        if (ob.jq) ob.jT = run ? now : 0; if (ob.dq) ob.dT = run ? now : 0; ob.jq = ob.dq = 0; /* 早按一点点也算：落地那一下马上跳 */
        const fr = m.st <= 0 && m.dv <= 0 && m.rc <= 0; inp.jump = run && now - ob.jT < OB.BUF && fr && (m.gnd || m.coy > 0) ? 1 : 0; inp.dive = run && now - ob.dT < OB.BUF && fr && m.dcd <= 0 ? 1 : 0; if (inp.jump) ob.jT = 0; if (inp.dive) ob.dT = 0;
        const h0 = m.hits, f0 = m.falls, j0 = m.jumps, d0 = m.dives, k0 = m.bonk, p0 = m.stp, y0 = m.y, x0 = m.x, z0 = m.z, fin0 = m.fin, out0 = m.out;
        obStep(L, m, inp, dt, t, all); if (ns > 1) { obTick(L, t); inp.jump = inp.dive = 0; obStep(L, m, inp, dt, t, all); }
        if (m.jumps > j0) sfx.rope(); if (m.dives > d0) sfx.whoosh(); if (m.hits > h0) { sfx.hit(); fx.vib(45); ob.shk = 1; obPop(x0, y0 + 0.9, z0, '💥', 34); if (m.by) { obFoeSay(m.by, '撞飞'); m.by = null; } } if (m.bonk > k0) { sfx.drum(); fx.vib(25); obPop(m.x, m.y + 0.7, m.z, '💥', 26); if (m.to) obBumpSay(m.to, '撞飞'); } if (m.stp > p0) { sfx.pop(); fx.vib(20); obPop(m.x, m.y, m.z, '⭐', 26); if (m.to) obBumpSay(m.to, '踩到'); } if (m.falls > f0) { sfx.die(); obPop(x0, L.finY < -2 ? 0 : Math.max(y0, -1), z0, '💦', 34); }
        if (m.fin && !fin0) { ob.finAt = now; sfx.win(); fx.vib(60); } if (m.out && !out0) { ob.finAt = now; sfx.lose(); fx.vib([60, 40, 90]); }
        if ((m.fin || m.out) && !G.q.includes(me.id) && !G.x.includes(me.id) && now - ob.repT > 1200) { ob.repT = now; const k = m.fin ? 'q' : 'x'; if (host) { if (!ob.pend[k].includes(me.id)) ob.pend[k].push(me.id); } else obNow({ t: m.fin ? 'obf' : 'obx', id: me.id, r: G.round }); } // 没收到就每 1.2 秒再讲一次
        if (now - ob.sent > OB.SEND) { ob.sent = now; obSend(obMsg(me.id, m, G)); }
      }
      if (L.race && run) { let lz = 1e9; for (const b of all) if (!b.out && !b.hide && b.z < lz) lz = b.z; for (const b of all) b.ru = 1 + clamp((b.z - lz - 8) / 28, 0, 1) * (b === m ? 0.2 : 0.1); } // 落后的人脚步快一点（最多快两成）
      if (run) { obTomStep(G, now); if (host && !ob.botsOff) obBotTom(G, now, el); }
      if (now - (ob.tlT || 0) > 400) { ob.tlT = now; if (run) obTally(G); if (!run && host) { let hm = 0; for (const b of all) if (b.dn && !isBot(b.id)) hm = 1; if (hm) for (const id in ob.bots) if (!ob.bots[id].dn && Math.random() < 0.5) ob.bots[id].dn = 1 + Math.floor(Math.random() * 3); } } // 有人跳舞，电脑也跟着跳
      if (run) for (const b of all) { if (b !== m && (b.hits || 0) > (b.h1 || 0)) obPop(b.x, b.y + 0.9, b.z, '💥', 24); b.h1 = b.hits || 0; if (b !== m && b.dn && b.tx == null) b.dn = 0; }
      if (host) {
        for (const id in ob.bots) { const b = ob.bots[id], bi = run && !ob.botsOff ? obBot(L, b, t, real, G, id, all) : ob.zero; obStep(L, b, bi, dt, t, all); if (ns > 1) { if (bi !== ob.zero) bi.jump = bi.dive = 0; obStep(L, b, bi, dt, t, all); } if ((b.fin || b.out) && !b.rep) { b.rep = 1; ob.pend[b.fin ? 'q' : 'x'].push(id); } if (now - (b.sent || 0) > (run ? 100 : 400)) { b.sent = now; obSend(obMsg(id, b, G)); } }
        if (L.ball && run) obBallStep(G, real, all, now);
        if (run) {
          if (!L.resp && el > 6) for (const id in ob.pos) { const p = ob.pos[id]; if (!p.rep && now - p.nt > OB.GONE) { p.rep = 1; ob.pend.x.push(id); } } // 掉线的人：生存关 6 秒没消息当他掉下去
          if (el > (L.race ? OB.RACE_T : L.ball ? OB.BALL_T : OB.SURV_T)) { ob.force = 1; if (L.ball && ob.bw == null) ob.bw = ob.ball.z < 0 ? 0 : 1; }
          obFlush(G);
        }
        if (!obLocal(G) && now - ob.kt > 1000) { ob.kt = now; bcast({ t: 'obk', r: G.round, e: Math.round(fx.tk(obKey(G))) }); }
      }
      while (ob.seenQ < G.q.length) { const id = G.q[ob.seenQ++]; obFeed(`✅ ${esc(obName(id))} 过关`, id === me.id); if (id !== me.id) sfx.chip(); const lf = G.need - G.q.length; if (L.race && m && obPlay(G, me.id) && !m.fin && lf > 0 && lf <= 2 && G.need > 1) { obSay(`⚠️ 只剩 ${lf} 个名额，快冲！`, 1800, 1); sfx.go(); } }
      while (ob.seenX < G.x.length) { const id = G.x[ob.seenX++]; obFeed(`💀 ${esc(obName(id))} 掉了`, id === me.id); const lf = G.alive.length - G.x.length - G.need; if (m && obPlay(G, me.id) && !m.out && lf === 1) { obSay(G.need === 1 ? '⚔️ 最后 2 个，单挑！' : '😱 再掉 1 个就过关，撑住！', 1900, 1); sfx.go(); } }
      if (run && m && now - ob.lastSay > 6000 && obPlay(G, me.id) && !m.fin) { const B = ob.ball, w = B && G.team ? (G.team[me.id] === 1 ? -B.z : B.z) : 0; if (w > 8) { ob.lastSay = now; obSay('🚨 球快过我们的线了，快推！', 1600, 1); sfx.err(); } else if (w < -9) { ob.lastSay = now; obSay('🔥 快赢了，再推一下！', 1500); } else if (L.race && el > 8 && m.ru > 1.12) { ob.lastSay = now + 6000; obSay('💨 你在后面，脚底生风！追上去', 1600); } }
      const mine = m && G.alive.includes(me.id); ob.flip = L.ball && mine && G.team && G.team[me.id] === 1 ? -1 : 1; ob.spec = !mine || ((m.out || m.fin) && now - ob.finAt > 1600);
      if (ob.spec) { const c = obCands(G); if (!ob.watch || !c.includes(ob.watch)) ob.watch = c[0] || null; }
    }
    if (!over && L.race && m) { let n = 1 + G.q.filter(id => id !== me.id).length; for (const b of all) if (b !== m && !b.hide && !G.q.includes(b.id) && b.z < m.z) n++; ob.plc = m.fin ? 0 : n; } else ob.plc = 0;
    const f = over ? ob.bots[G.rank[0]] : ob.spec ? obOf(ob.watch) || m : m; ob.fb = f || null; // 镜头跟的那一颗
    if (over) ob.flip = 1; const ar = over || L.race ? 1 : L.ball ? 0.75 : 0.6; // 场地关：镜头不完全跟人，往场地中间靠一点（看得到更多）
    const fxp = f ? f.x * ar : 0, fyp = f ? Math.max(f.y, -2.5) : 0, fzp = f ? f.z * ar : 0;
    if (!ob.cam) ob.cam = { x: fxp, y: fyp, z: fzp }; else { const k = Math.min(1, real * 7); ob.cam.x += (fxp - ob.cam.x) * k; ob.cam.y += (fyp - ob.cam.y) * Math.min(1, real * 4); ob.cam.z += (fzp - ob.cam.z) * k; }
    ob.shk = Math.max(0, ob.shk - real * 3.2); obDraw(G, t, real, over);
    if (now - ob.hud > 100) { ob.hud = now; obHud(G, el, over); }
  }
  // ── HUD（DOM，每 100ms 更新一次；内容一样就不动 DOM）──
  function obHud(G, el, over) {
    const cv = $('#obCv'); if (!cv) return; const q = id => document.getElementById(id), K = OB_K[G.kind], m = ob.me, now = performance.now(), set = (e, k, h) => { if (e && ob[k] !== h) { ob[k] = h; e.innerHTML = h; } };
    cv.classList.toggle('spec', !!ob.spec && !over); cv.classList.toggle('over', over); cv.classList.toggle('flat', !ob.r3);
    set(q('obInfo'), 'infoH', over ? '<small>结束</small><b>👑 颁奖</b>' : `<small>第 ${G.round} / 3 关${G.round >= 3 ? ' · 决赛' : ''}</small><b>${K.e} ${K.n}</b>`);
    const lim = K.race ? OB.RACE_T : K.team ? OB.BALL_T : OB.SURV_T, rem = Math.max(0, Math.ceil(lim - el)), myT = G.team && G.team[me.id] != null ? G.team[me.id] : null;
    const a = over ? '🏆' : K.team ? '🔴 对 🔵' : K.race ? `✅ ${Math.min(G.q.length, G.need)} / ${G.need}` : `🧍 ${G.alive.length - G.x.length} → ${G.need}`;
    const b = over ? '' : el < 0 ? '准备…' : K.team ? `${myT != null ? '你是' + OB_TN[myT] + ' · ' : ''}${rem} 秒` : K.race ? `${G.need === 1 ? '第一个到的赢' : `前 ${G.need} 名过关`} · ${rem} 秒` : G.need === 1 ? '留到最后的赢' : `留到最后 ${G.need} 个`;
    set(q('obMid'), 'midH', `<b>${a}</b><span class="${!over && el >= 0 && (K.race || K.team) && rem <= 10 ? 'go' : ''}">${b}</span>`);
    let h = '';
    const names = ids => ids.map(id => esc(obName(id))).join('、') || '—';
    if (over) { if (fx.t('obOver:' + G.seed) < 2700 && G.win) h = `<h5>👑 ${esc(obName(G.win))} 是布丁王！</h5>`; }
    else if (el < 0) {
      const prev = G.round > 1 ? (G.hist || [])[G.round - 2] : null;
      if (prev && el < -(OB.CDN - OB.RES)) h = `<h5>第 ${G.round - 1} 关结束</h5><p>✅ 过关：${names(prev.q)}</p><p class="m">😵 淘汰：${names(prev.x)}</p>${prev.q.includes(me.id) ? '<p class="w">你过关了！🎉</p>' : prev.x.includes(me.id) ? '<p class="w">你淘汰了，留下来丢 🍅 整他们</p>' : ''}`;
      else { const rule = K.team ? `赢的那队过关${myT != null ? ` · 你是${OB_TN[myT]}，把球往前推过${myT ? '红' : '蓝'}线` : ''}` : G.need === 1 ? (K.race ? '🏆 决赛：第一个到终点的就是布丁王' : '🏆 决赛：留到最后的就是布丁王') : K.race ? `前 ${G.need} 名到终点的过关` : `留到最后的 ${G.need} 个过关`; h = `<h5>第 ${G.round} 关 · ${K.e} ${K.n}</h5><p>${K.tip}</p><p class="w">${rule}</p><p class="m">等的时候按跳 = 跳舞 🕺</p><h4>${Math.max(1, Math.ceil(-el))}</h4>`; }
    } else if (m && G.alive.includes(me.id)) {
      if (m.fin && now - ob.finAt < 2600) h = '<h5>✅ 你过关了！</h5><p class="m">按 🍅 丢还在跑的人</p>';
      else if (m.out && now - ob.finAt < 2600) h = '<h5>😵 你掉下去了</h5><p class="m">按 🍅 丢还没掉的人，报仇</p>';
      else if (el < 1.1) h = '<h4 style="margin:0">冲！</h4>';
    }
    const msg = q('obMsg'); if (msg && ob.msgH !== h) { ob.msgH = h; msg.innerHTML = h; msg.classList.toggle('on', !!h); }
    { const n = ob.note, s = !h && n && n.t > now ? n.h : '', sy = q('obSay'); if (sy && ob.sayH !== s) { ob.sayH = s; sy.classList.remove('on'); if (s) { sy.innerHTML = s; void sy.offsetWidth; sy.classList.add('on'); } } const tb = q('obTom'); if (tb) { tb.classList.toggle('no', !(G.ids.includes(me.id) && ob.spec && !over)); tb.style.setProperty('--cd', clamp((ob.tomT - now) / OB.TOM, 0, 1).toFixed(2)); } }
    const who = q('obWhoN'); if (who) { const t1 = ob.watch ? '👀 ' + pname(ob.watch) : '👀 没有人了', t2 = !G.ids.includes(me.id) ? '旁观' : !G.alive.includes(me.id) ? '你淘汰了 · 丢🍅整他' : m && m.fin ? '你过关了' : m && m.out ? '你掉下去了' : ''; if (ob.whoH !== t1 + t2) { ob.whoH = t1 + t2; who.textContent = t1; const s2 = q('obWhoS'); if (s2) s2.textContent = t2; } }
    const feed = q('obFeed'); if (feed) { const live = ob.feed.filter(f => now - f.t < 4500); if (live.length !== ob.feed.length || ob.feedDirty) { ob.feed = live; ob.feedDirty = 0; feed.innerHTML = live.map(f => `<div class="${f.me ? 'me' : ''}">${f.h}</div>`).join(''); } }
    const dv = q('obDive'); if (dv && m) dv.style.setProperty('--cd', clamp(m.dcd / OB.DCD, 0, 1).toFixed(2));
  }
  // ── 画：3D 或 2D；名字画在上面那层 2D ──
  function obDraw(G, t, dt, over) {
    const cv = ob.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (ob.r3 && t > 1 && dt > 0) { ob.ema = (ob.ema || 0.016) * 0.97 + dt * 0.03; if (ob.ema > OB.SLOW) ob3Off(); } // 太卡（< 18 帧）就换 2D：顺比好看重要
    let P; if (ob.r3) { P = ob3Draw(G, t, dt, over); if (gfxWait(ob.r3)) P = ob2Draw(ctx, G, t, W, H, over); else ctx.clearRect(0, 0, W, H); if (!P) return; } else P = ob2Draw(ctx, G, t, W, H, over);
    const ids = over ? (G.rank || []).slice(0, 3) : G.alive; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    ids.forEach((id, i) => { const b = over ? ob.bots[id] : obOf(id); if (!b || b.out || b.hide || b.fall > 0 || (!over && Math.min(b.vy || 0, b.nvy || 0) < -9)) return; /* 掉到平台下面的：名字不留在平台上 */ const p = P(b.x, b.y + 1.95, b.z); if (p.z > 1 || p.x < -40 || p.x > W + 40 || p.y < 0 || p.y > H) return;
      const mine = id === me.id, tm = !over && G.team && G.team[id] != null ? OB_TC[G.team[id]] : null, txt = (over ? ['🥇 ', '🥈 ', '🥉 '][i] : mine ? '▼ ' : '') + obName(id) + (id === ob.foe && !over ? ' 😡' : mine && ob.L.race && ob.plc && !over ? ' 第' + ob.plc : '');
      rcText(ctx, txt, p.x, p.y, mine || over ? 13 : 11, mine || over ? 800 : 700, tm || (id === ob.foe && !over ? '#ff9a8a' : mine ? '#ffe9a8' : '#fff'), 'rgba(0,0,0,.65)'); });
    obFxDraw(ctx, P, W, H);
  }
  function obFxDraw(ctx, P, W, H) { // 💥 ⭐ 💦 和番茄：画在上面那层，3D 不用多画东西
    const now = performance.now(); ctx.textBaseline = 'middle';
    for (const a of ob.toms) { if (a.hit) continue; const k = clamp((now - a.t) / OB.TF, 0, 1), c = P(a.x, a.y + 0.06, a.z), rx = P(a.x + 1.2, a.y + 0.06, a.z), rz = P(a.x, a.y + 0.06, a.z + 1.2); if (c.z > 1 || c.z < -1) continue; const me1 = a.to === me.id;
      ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(now / 90)); ctx.fillStyle = 'rgba(255,60,50,.3)'; ctx.strokeStyle = me1 ? '#ff2d1f' : '#ff8a7a'; ctx.lineWidth = me1 ? 4 : 2.5; ctx.beginPath(); ctx.ellipse(c.x, c.y, Math.max(6, Math.abs(rx.x - c.x)), Math.max(3, Math.abs(rz.y - c.y)), 0, 0, 6.2832); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
      const s = Math.max(20, Math.abs(rx.x - c.x) * 0.95), sx = a.by === me.id ? W / 2 : c.x + (c.x < W / 2 ? 1 : -1) * W * 0.4, sy = a.by === me.id ? H * 0.85 : -20, x = sx + (c.x - sx) * k, y = sy + (c.y - sy) * k - Math.sin(k * Math.PI) * H * 0.16; ctx.save(); ctx.translate(x, y); ctx.rotate(k * 9); ctx.font = Math.round(s * (1.5 - 0.5 * k)) + 'px sans-serif'; ctx.fillText('🍅', 0, 0); ctx.restore(); }
    for (let i = ob.pops.length - 1; i >= 0; i--) { const a = ob.pops[i], k = (now - a.t) / 480; if (k >= 1) { ob.pops.splice(i, 1); continue; } const p = P(a.x, a.y + k * 0.7, a.z); if (p.z > 1 || p.z < -1) continue; ctx.globalAlpha = 1 - k * k; ctx.font = Math.round(a.s * (0.6 + Math.sin(Math.min(1, k * 2) * 1.57) * 0.7)) + 'px sans-serif'; ctx.fillText(a.e, p.x, p.y); }
    ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
  }
  function obHead(id, m) { const k = id + m, H = ob.hd; if (!H[k]) { H[k] = new Image(); chxImgSoon(id, 64, m, u => { if (H[k]) H[k].src = u; }); } const im = H[k].complete && H[k].naturalWidth ? H[k] : H[id] || null; if (im) H[id] = im; return im; }
  function ob2Draw(ctx, G, t, W, H, over) { // 2D 斜俯视（3D 载不到 / 太卡）：远的在上面，高的往上画
    const L = ob.L, c = ob.cam || { x: 0, y: 0, z: 0 }, s = Math.min(W / 13, H / 14), ox = W / 2, oy = H * (L.race ? 0.64 : 0.55), kz = 0.62, ky = 0.8;
    const fl = ob.flip || 1, P = (x, y, z) => ({ x: ox + (x - c.x) * fl * s, y: oy + ((z - c.z) * fl * kz - (y - c.y) * ky) * s, z: 0.5 }), hex = n => '#' + n.toString(16).padStart(6, '0');
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hex(L.sky)); g.addColorStop(1, over ? '#0c0916' : '#c9792e'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const box = (cx, cy, cz, w, d, th, col, col2) => { let a = P(cx - w / 2, cy, cz - d / 2), b = P(cx + w / 2, cy, cz + d / 2); if (a.y > b.y) [a, b] = [b, a]; if (b.y < -60 || a.y > H + 60) return; ctx.fillStyle = col2; ctx.fillRect(a.x, b.y, b.x - a.x, th * ky * s); ctx.fillStyle = col; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); };
    if (L.tiles) { const T = L.tiles; T.list.forEach((q, k) => { const left = T.drop[k] - t; if (left <= -0.6) return; const warn = left < OB.WARN, on = warn && Math.sin(t * 22) > 0; ctx.globalAlpha = left <= 0 ? 0.35 : 1; box(q.x, left <= 0 ? left * left * -14 : 0, q.z, T.s - 0.14, T.s - 0.14, 0.4, on ? '#ff5b4a' : (k + Math.floor(k / T.m) * (T.m % 2 ? 0 : 1)) % 2 ? '#f3e3c0' : '#e6cf9c', '#9a7a48'); ctx.globalAlpha = 1; }); }
    else if (L.disc) { const r = obDiscR(t), T = obTilt(L, t), p = P(0, 0, 0); if (r > 0) { ctx.fillStyle = '#9a6a3c'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 0.5 * ky * s, r * s, r * s * kz, 0, 0, 6.2832); ctx.fill(); const gg = ctx.createLinearGradient(p.x - T.dx * r * s, p.y - T.dz * r * s * kz, p.x + T.dx * r * s, p.y + T.dz * r * s * kz); gg.addColorStop(0, '#fff3cf'); gg.addColorStop(1, T.a > 0.05 ? '#d9a35a' : '#f3dca8'); ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * s, r * s * kz, 0, 0, 6.2832); ctx.fill(); } }
    else L.plats.slice().sort((a, b) => a.cz - b.cz || a.cy - b.cy).forEach(p => box(p.cx, p.cy, p.cz, p.w, p.d, p.th, hex(OB_PC[p.c] || OB_PC[0]), p.push ? '#b5483c' : '#8a7350'));
    if (L.fin != null) { const a = P(-5.5, L.finY, L.fin), b = P(5.5, L.finY, L.fin); ctx.strokeStyle = '#1a1210'; ctx.lineWidth = 5; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]); ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🏁', (a.x + b.x) / 2, a.y - 8); }
    if (L.ball) { const a = P(-11, 0, -14.5), b = P(11, 0, -14.5), a2 = P(-11, 0, 14.5), b2 = P(11, 0, 14.5); ctx.lineWidth = 6; ctx.strokeStyle = OB_TC[1]; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.strokeStyle = OB_TC[0]; ctx.beginPath(); ctx.moveTo(a2.x, a2.y); ctx.lineTo(b2.x, b2.y); ctx.stroke(); }
    for (const o of L.obs) {
      if (o.t === 'beam') { const w = obBeamW(o, t); if (o.disc && t < 5) continue; const len = o.disc ? obDiscR(t) : o.len, a = obBeamA(o, t), ux = Math.sin(a) * len, uz = Math.cos(a) * len, y = o.disc ? 0 : o.y, a1 = P(o.x - ux, y + 0.4, o.z - uz), b1 = P(o.x + ux, y + 0.4, o.z + uz); ctx.strokeStyle = Math.abs(w) < 0.1 ? '#b98' : '#e5484d'; ctx.lineWidth = Math.max(4, s * 0.4); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.stroke(); ctx.lineCap = 'butt'; }
      else if (o.t === 'ham') { const a = obHamA(o, t), hx = o.x + o.L * Math.sin(a), hy = o.y + o.top - o.L * Math.cos(a), p0 = P(o.x, o.y + o.top, o.z), p1 = P(hx, hy, o.z), sh = P(hx, o.y, o.z); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, s * 0.8, s * 0.4, 0, 0, 6.2832); ctx.fill(); ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); ctx.fillStyle = '#e5484d'; ctx.beginPath(); ctx.arc(p1.x, p1.y, s * 0.95, 0, 6.2832); ctx.fill(); }
    }
    const list = []; (over ? (G.rank || []).slice(0, 3) : G.alive).forEach(id => { const b = over ? ob.bots[id] : obOf(id); if (b && !b.out && !b.hide && !(b.fall > 0)) list.push([id, b]); });
    if (ob.ball) list.push([null, { x: ob.ball.x, y: 0, z: ob.ball.z, ball: 1 }]);
    list.sort((a, b) => (a[1].z - b[1].z) * fl);
    for (const [id, b] of list) {
      if (b.ball) { const p = P(b.x, OB.BR, b.z), q = P(b.x, 0, b.z); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, OB.BR * s, OB.BR * s * 0.5, 0, 0, 6.2832); ctx.fill(); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e2a94a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, OB.BR * s * 0.95, 0, 6.2832); ctx.fill(); ctx.stroke(); continue; }
      const gy = obGround(L, b.x, b.z, t, b.y + 0.5), p = P(b.x, b.y, b.z), sq = b.sq || 1, w = s * 0.43 / Math.sqrt(sq), h = s * 0.82 * sq, lie = b.dv > 0 || b.rc > 0 || b.st > 0;
      if (gy > -90) { const q = P(b.x, gy, b.z); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, s * 0.42, s * 0.2, 0, 0, 6.2832); ctx.fill(); }
      ctx.save(); ctx.translate(p.x, p.y - (lie ? h * 0.3 : 0)); if (lie) ctx.rotate(b.st > 0 ? b.roll : 1.2 * (Math.sin(b.yaw) >= 0 ? 1 : -1));
      ctx.fillStyle = pcolor(id); ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(w, 0); ctx.lineTo(w * 0.68, -h); ctx.lineTo(-w * 0.68, -h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = G.team && G.team[id] != null && !over ? OB_TC[G.team[id]] : '#6b3d16'; ctx.fillRect(-w * 0.7, -h - s * 0.1, w * 1.4, s * 0.14);
      const hd = obHead(id, obMood(G, id, b, t, over)), z = s * 1.15; if (hd) ctx.drawImage(hd, -z / 2, -h - z * 0.62, z, z); else { ctx.fillStyle = '#1a1210'; const ex = Math.sin(b.yaw) * w * 0.25; ctx.beginPath(); ctx.arc(ex - w * 0.26, -h * 0.6, s * 0.06, 0, 6.2832); ctx.arc(ex + w * 0.26, -h * 0.6, s * 0.06, 0, 6.2832); ctx.fill(); } ctx.restore();
    }
    return P;
  }
  // ── 3D ──
  function obWhoOff(r3) { for (const id in r3.who) { const w = r3.who[id]; try { if (w.a) w.a.dispose(); if (w.hat) w.hat.geometry.dispose(); } catch {} } r3.who = {}; }
  function ob3Off() { if (!ob || !ob.r3) return; obWhoOff(ob.r3); try { ob.r3.renderer.dispose(); ob.r3.renderer.domElement.remove(); } catch {} ob.r3 = null; ob.no3d = 1; fx.toast('手机有点卡，换成 2D 画面（比较顺）'); }
  function ob3Tex(draw, w, h) { const T = THREE, c = document.createElement('canvas'); c.width = w || 64; c.height = h || 64; draw(c.getContext('2d'), c.width, c.height); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.wrapS = tx.wrapT = T.RepeatWrapping; return tx; }
  function ob3Init() {
    if (!ob || ob.r3 || ob.no3d || !window.THREE) return; const T = THREE; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch { ob.no3d = 1; return; }
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); renderer.jkSoft().domElement.className = 'ob3d';
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.1, 400), LM = c => new T.MeshLambertMaterial({ color: c });
    scene.add(new T.HemisphereLight(0xffffff, 0xd8c4a0, 2.1)); const sun = new T.DirectionalLight(0xfff1d6, 1.5); sun.position.set(-30, 60, 40); scene.add(sun);
    const geo = { box: new T.BoxGeometry(1, 1, 1), ball: new T.SphereGeometry(1, 16, 12), sh: new T.CircleGeometry(0.46, 14), cyl: new T.CylinderGeometry(1, 1, 1, 14), disc: new T.CylinderGeometry(1, 0.94, 0.6, 44) };
    const chk = ob3Tex((x, w) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); x.fillStyle = '#e4dccb'; x.fillRect(0, 0, w / 2, w / 2); x.fillRect(w / 2, w / 2, w / 2, w / 2); });
    const stripe = ob3Tex((x, w) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); x.fillStyle = '#e5484d'; x.fillRect(0, 0, w / 2, w); }); stripe.repeat.set(1, 6);
    const flag = ob3Tex((x, w) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); x.fillStyle = '#1a1210'; x.fillRect(0, 0, w / 2, w / 2); x.fillRect(w / 2, w / 2, w / 2, w / 2); }); flag.repeat.set(8, 1);
    const pie = ob3Tex((x, w) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#fff3cf' : '#f0c98a'; x.beginPath(); x.moveTo(w / 2, w / 2); x.arc(w / 2, w / 2, w, i * Math.PI / 6, (i + 1) * Math.PI / 6); x.fill(); } x.strokeStyle = '#c98a3c'; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 4, 0, 6.2832); x.stroke(); }, 256, 256);
    const bt = ob3Tex((x, w) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); x.fillStyle = '#f2c14e'; for (let i = 0; i < 4; i++) x.fillRect(i * w / 4, 0, w / 8, w); x.fillStyle = '#e5484d'; x.fillRect(0, w * 0.42, w, w * 0.16); }, 128, 128);
    const mat = { sh: new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }), red: LM(0xe5484d), dark: LM(0x5a4a3a), stripe: new T.MeshLambertMaterial({ map: stripe }), flag: new T.MeshLambertMaterial({ map: flag }), pie: new T.MeshLambertMaterial({ map: pie }), ball: new T.MeshLambertMaterial({ map: bt }), tile: new T.MeshLambertMaterial({ color: 0xffffff }), tc: OB_TC.map(c => LM(new T.Color(c))), vc: new T.MeshLambertMaterial({ vertexColors: true }), sc: new T.MeshBasicMaterial({ vertexColors: true }), my: new T.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.62, depthWrite: false }) };
    ob.r3 = { renderer, scene, cam, T, geo, mat, chk, who: {}, lv: null, tmp: [], ch: {}, W: 0, H: 0, v: new T.Vector3(), up: new T.Vector3(0, 1, 0), nv: new T.Vector3(), o: new T.Object3D(), col: new T.Color() };
    const cv = $('#obCv'); if (cv) cv.insertBefore(renderer.domElement, cv.firstChild);
    ob.dirty3 = 1;
  }
  function obHatG(kind, col) { // 头上那颗：布丁（自己的颜色 + 焦糖 + 樱桃）；赢的换皇冠；海上的大布丁也是它
    const T = ob.r3.T, C = (a, b, h, n, op) => new T.CylinderGeometry(a, b, h, n || 12, 1, !!op), c = new T.Color(col);
    if (kind === 'crown') { const L = [[C(0.26, 0.24, 0.15, 10), 0xf2c14e, 0, 0.07, 0]]; for (let i = 0; i < 5; i++) L.push([new T.ConeGeometry(0.075, 0.2, 5), i % 2 ? 0xffe08a : 0xf2c14e, Math.sin(i * 1.2566) * 0.2, 0.22, Math.cos(i * 1.2566) * 0.2]); L.push([new T.SphereGeometry(0.05, 6, 5), 0xe5484d, 0, 0.08, 0.25]); return rcMerge(L); }
    return rcMerge([[C(0.2, 0.3, 0.25, 12, 1), c.clone().lerp(new T.Color(0xfff6d8), 0.12), 0, 0.125, 0], [C(0.215, 0.225, 0.07), c.clone().multiplyScalar(0.4), 0, 0.27, 0], [new T.SphereGeometry(0.062, 7, 5), 0xd8243c, 0, 0.35, 0]]);
  }
  function ob3Char(id, G, over, first) { // 一个人：先放好位置和影子，人物一格做一个（obPerson），开始那一下不会停
    const r3 = ob.r3, T = r3.T, g = new T.Group(), tg = new T.Group(), mine = id === me.id && !over; g.add(tg);
    const sh = new T.Mesh(r3.geo.sh, mine ? r3.mat.my : r3.mat.sh); sh.rotation.x = -Math.PI / 2; r3.lv.add(g); r3.lv.add(sh); return { g, tg, sh, ph: Math.random() * 6, ss: mine ? 1.35 : 1, tm: !over && G.team && G.team[id] != null ? G.team[id] : null, crown: over && first ? 1 : 0, a: null };
  }
  function obPerson(id, ch) { // 人物一关一关沿用；队伍 / 皇冠变了只换帽子
    const r3 = ob.r3, T = r3.T, w = r3.who[id] || (r3.who[id] = {}), key = ch.crown ? 'crown' : ch.tm != null ? OB_TC[ch.tm] : pcolor(id);
    if (!w.a) { w.a = chx3(id, { h: OB.H, even: true, ring: false, shadow: false, outline: false, lod: 1, fast: true }); w.an = w.md = ''; }
    if (w.key !== key) { w.key = key; const ge = obHatG(ch.crown ? 'crown' : 'pud', key); if (w.hat) { w.hat.geometry.dispose(); w.hat.geometry = ge; } else { w.hat = new T.Mesh(ge, r3.mat.vc); w.hat.position.y = -0.05; w.a.head.add(w.hat); } }
    ch.a = w.a; ch.w = w; w.a.g.position.set(0, -0.55, 0); w.a.g.rotation.set(0, 0, 0); ch.tg.add(w.a.g);
  }
  function obMood(G, id, b, t, over) { // 脸：被打晕、快掉下去怕、扑的时候认真、整到人得意、过关开心
    if (over) return G.rank[0] === id ? 'happy' : G.rank[1] === id ? 'ok' : 'hurt'; if (b.st > 0) return 'ko'; if (b.fin || b.dn) return 'happy'; if (b.dv > 0 || b.bp > 0) return 'focus'; if (b.vy < -7 || (b.nvy || 0) < -7) return 'scared';
    const L = ob.L, now = performance.now(), n = (b.bonk || 0) + (b.stp || 0); if (n > (b.b1 || 0)) { b.b1 = n; b.smT = now + 1600; } if ((b.falls || 0) + (b.hits || 0) > (b.f1 || 0)) { b.f1 = (b.falls || 0) + (b.hits || 0); b.anT = now + 2200; } if (now < b.smT) return 'smug';
    if (L.tiles) { const T = L.tiles, i = Math.floor(b.x / T.s + T.m / 2), j = Math.floor(b.z / T.s + T.m / 2); if (T.drop[j * T.m + i] - t < OB.WARN) return 'scared'; } else if (L.disc && Math.hypot(b.x, b.z) > obDiscR(t) - 1.4) return 'scared';
    for (const a of ob.toms) if (!a.hit && a.to === id) return 'wow'; return now < b.anT ? 'angry' : 'ok';
  }
  function obAnim(G, id, b, over, mv) { // 动作
    if (over) return !b.gnd ? 'jump' : G.rank[0] === id ? 'cheer' : G.rank[1] === id ? 'dance2' : 'cry'; if (b.st > 0) return 'fall'; if (b.dv > 0 || b.rc > 0) return 'swim'; if (b.fin) return 'dance' + (1 + Math.floor(obHash(id.length + b.x) * 3) % 3); if (b.dn) return 'dance' + b.dn;
    if (b.bp > 0) return 'push'; const vy = b.tx != null ? b.nvy || 0 : b.vy; if (b.tx != null ? Math.abs(vy) > 2.4 : !b.gnd && Math.abs(vy) > 1) return vy > 0 ? 'jump' : 'fall'; return mv ? (b.ru > 1.12 ? 'sprint' : 'run') : 'idle';
  }
  function ob3Build(G) { // 每一关重新搭场景
    const r3 = ob.r3, T = r3.T, L = ob.L, over = G.ph === 'over'; if (r3.lv) { r3.scene.remove(r3.lv); r3.tmp.forEach(o => { try { o.dispose(); } catch {} }); }
    const lv = new T.Group(), keep = o => { r3.tmp.push(o); return o; }, mesh = (geo, m, x, y, z, sx, sy, sz, par) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); (par || lv).add(o); return o; };
    r3.lv = lv; r3.tmp = []; r3.ch = {}; r3.scene.add(lv); ob.dirty3 = 0; { const top = new T.Color(L.sky), low = top.clone().lerp(new T.Color(over ? 0x5a3a7a : 0xfff1d0), 0.72), q = '#' + low.getHexString(), sk = rcSky('#' + top.clone().multiplyScalar(0.86).getHexString(), q, q, 0.5); keep(sk.geometry); keep(sk.material); lv.add(sk); r3.sky = sk; r3.scene.background = low; r3.scene.fog = new T.Fog(low, 55, 190); }
    const sea = new T.Mesh(keep(new T.PlaneGeometry(700, 700)), keep(rcFlat(over ? '#120e20' : '#c9792e', r3.scene.fog))); sea.rotation.x = -Math.PI / 2; sea.position.y = OB.KILL - 3; sea.renderOrder = 2; lv.add(sea); /* 近的先画，海和天最后画：被挡住的不用涂 */
    { const n = 16, ge = keep(obHatG('pud', 0xffffff)), im = keep(new T.InstancedMesh(ge, r3.mat.sc, n)), R = obRng(L.seed + 5), len = L.race && L.fin != null ? -L.fin : 0, CL = [0xffd86b, 0xff9db0, 0x9be3a8, 0xb9a2ff, 0xffb26b, 0x8fd0ff]; // 焦糖海上的大布丁：一次画完
      { const N = ge.attributes.normal, K = ge.attributes.color; for (let i = 0; i < N.count; i++) { const k = 0.6 + 0.08 * N.getY(i) + 0.48 * Math.max(0, N.getX(i) * -0.384 + N.getY(i) * 0.768 + N.getZ(i) * 0.512); K.setXYZ(i, K.getX(i) * k, K.getY(i) * k, K.getZ(i) * k); } } /* 光先算好写进颜色：背景很大块，每个点都算光会发烫 */
      for (let i = 0; i < n; i++) { const s = 26 + R() * 26, a = i / n * 6.283 + R() * 0.3, sd = i % 2 ? 1 : -1; if (len) r3.o.position.set(sd * (26 + R() * 30), OB.KILL - 3.5, 8 - i / n * (len + 50)); else r3.o.position.set(Math.cos(a) * (34 + R() * 26), OB.KILL - 3.5, Math.sin(a) * (34 + R() * 26)); R(); r3.o.rotation.set(0, 0, 0); r3.o.scale.set(s, s * (0.8 + R() * 0.5), s); r3.o.updateMatrix(); im.setMatrixAt(i, r3.o.matrix); im.setColorAt(i, r3.col.set(CL[i % CL.length])); } im.frustumCulled = false; im.renderOrder = 1; lv.add(im); r3.puds = { im, m: im.instanceMatrix.array.slice(), c: im.instanceColor.array.slice(), k: -1, n }; }
    r3.pm = L.plats.map(p => { const tx = keep(r3.chk.clone()); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(p.w / 2.2)), Math.max(1, Math.round(p.d / 2.2))); return mesh(r3.geo.box, keep(new T.MeshLambertMaterial({ color: OB_PC[p.c] || OB_PC[0], map: tx })), p.cx, p.cy - p.th / 2, p.cz, p.w, p.th, p.d); });
    r3.tiles = null; r3.disc = null; r3.bm = []; r3.hm = []; r3.ballM = null;
    if (L.tiles) { const Tl = L.tiles, im = new T.InstancedMesh(r3.geo.box, r3.mat.tile, Tl.list.length); r3.ts = []; Tl.list.forEach((q, k) => { r3.o.position.set(q.x, -0.25, q.z); r3.o.rotation.set(0, 0, 0); r3.o.scale.set(Tl.s - 0.14, 0.5, Tl.s - 0.14); r3.o.updateMatrix(); im.setMatrixAt(k, r3.o.matrix); im.setColorAt(k, r3.col.set((k + Math.floor(k / Tl.m) * (Tl.m % 2 ? 0 : 1)) % 2 ? 0xf3e3c0 : 0xe2c88e)); r3.ts[k] = 0; }); lv.add(im); r3.tiles = im; keep(im); }
    if (L.disc) { const dg = new T.Group(); lv.add(dg); const dm = mesh(r3.geo.disc, r3.mat.pie, 0, -0.3, 0, 10, 1, 10, dg); r3.disc = { g: dg, m: dm }; }
    for (const o of L.obs) {
      if (o.t === 'beam') { const g = new T.Group(); g.position.set(o.x, o.y, o.z); (o.disc ? r3.disc.g : lv).add(g); const bar = mesh(r3.geo.box, r3.mat.stripe, 0, 0.38, 0, 0.45, 0.5, o.len * 2, g); mesh(r3.geo.cyl, r3.mat.dark, 0, 0.45, 0, 0.36, 0.9, 0.36, g); r3.bm.push({ o, g, bar }); }
      else if (o.t === 'ham') { const g = new T.Group(), ma = keep(r3.mat.dark.clone()), mb = keep(r3.mat.red.clone()), mf = keep(r3.mat.dark.clone()); g.position.set(o.x, o.y + o.top, o.z); lv.add(g); mesh(r3.geo.cyl, ma, 0, -o.L / 2, 0, 0.09, o.L, 0.09, g); mesh(r3.geo.ball, mb, 0, -o.L, 0, 0.95, 0.95, 0.95, g); const fr = new T.Group(); lv.add(fr); mesh(r3.geo.box, mf, o.x, o.y + o.top, o.z, 7.4, 0.3, 0.3, fr); mesh(r3.geo.box, mf, o.x - 3.6, o.y + o.top / 2 - 0.4, o.z, 0.25, o.top + 0.8, 0.25, fr); mesh(r3.geo.box, mf, o.x + 3.6, o.y + o.top / 2 - 0.4, o.z, 0.25, o.top + 0.8, 0.25, fr); r3.hm.push({ o, g, fr, mg: [ma, mb], mf: [mf] }); } // 每个大锤自己的材质：挡到镜头时可以各自变透明
    }
    r3.arch = null; if (L.fin != null) { const ag = new T.Group(), m1 = keep(r3.mat.flag.clone()), m2 = keep(r3.mat.dark.clone()); lv.add(ag); mesh(r3.geo.box, m1, 0, L.finY + 3.3, L.fin, 11.6, 0.9, 0.2, ag); mesh(r3.geo.box, m2, -5.8, L.finY + 1.7, L.fin, 0.3, 3.6, 0.3, ag); mesh(r3.geo.box, m2, 5.8, L.finY + 1.7, L.fin, 0.3, 3.6, 0.3, ag); r3.arch = { g: ag, mats: [m1, m2] }; mesh(r3.geo.box, r3.mat.flag, 0, L.finY + 0.02, L.fin, 11.6, 0.03, 0.7); }
    if (L.ball) { r3.ballM = mesh(r3.geo.ball, r3.mat.ball, 0, OB.BR, 0, OB.BR, OB.BR, OB.BR); mesh(r3.geo.box, r3.mat.tc[1], 0, 0.02, -14.5, 22, 0.04, 1); mesh(r3.geo.box, r3.mat.tc[0], 0, 0.02, 14.5, 22, 0.04, 1); mesh(r3.geo.box, r3.mat.dark, 0, 0.02, 0, 22, 0.04, 0.25); }
    lv.children.forEach(o => { const i = r3.pm.indexOf(o); if (o !== r3.ballM && !r3.hm.some(q => q.g === o) && !r3.bm.some(q => q.g === o) && !(r3.disc && r3.disc.g === o) && !(i >= 0 && L.plats[i].mv)) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); /* 不会动的东西：位置算一次就好 */
    (over ? (G.rank || []).slice(0, 3) : G.alive).forEach((id, i) => { r3.ch[id] = ob3Char(id, G, over, i === 0); }); for (const id in r3.who) if (!r3.ch[id]) { const w = r3.who[id]; if (w.a) w.a.dispose(); if (w.hat) w.hat.geometry.dispose(); delete r3.who[id]; }
    for (const id in r3.ch) if (r3.who[id]) obPerson(id, r3.ch[id]); // 已经做好的人马上搬过来
  }
  function ob3Draw(G, t, dt, over) {
    const r3 = ob.r3, cv = r3.renderer.domElement, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return null;
    if (r3.W !== W || r3.H !== H) { r3.W = W; r3.H = H; r3.renderer.setSize(W, H, false); r3.cam.aspect = W / H; r3.cam.fov = clamp(2 * Math.atan(Math.tan(31 * Math.PI / 180) / (W / H)) * 180 / Math.PI, 46, 80); r3.cam.updateProjectionMatrix(); } // 直的手机也看得够宽
    ob3Pose(G, t, over, W, H, dt); const cam = r3.cam; cam.updateMatrixWorld(); rcSkyAt(r3.sky, cam, (cam.position.y - OB.KILL + 3) / 330); obPuds(r3.puds, cam); r3.renderer.render(r3.scene, cam);
    const v = r3.v; return (x, y, z) => { v.set(x, y, z).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; };
  }
  // ── 挡到镜头的东西变透明 / 收起来 ──
  // obV = 「镜头 → 主角」这条线（h = 从主角往镜头的水平方向）。一样东西该画多实：0 看不到，1 实心。只管在镜头和主角中间的；主角前面的机关、贴在他身边会打到他的，照画。
  const obV = { on: 0, cx: 0, cy: 0, cz: 0, dx: 0, dy: 0, dz: 1, D: 1, tx: 0, tz: 0, hx: 0, hz: 1 };
  function obSeeH(px, pz) { // 纯装饰的高东西（大锤 + 架子、终点门）：主角过了它 1.3 米（打不到他了）开始淡，2.3 米整个收起来。不然一根柱子 / 杆子在镜头前面就塞满画面
    const V = obV, k = 2.3 - ((px - V.tx) * V.hx + (pz - V.tz) * V.hz); return k < 0 ? 0 : k > 1 ? 1 : k;
  }
  function obSeeP(px, py, pz, r) { // 一颗球（大球）：离线多近
    const V = obV; let u = (px - V.cx) * V.dx + (py - V.cy) * V.dy + (pz - V.cz) * V.dz; u = u < 0 ? 0 : u > V.D ? V.D : u;
    const sd = V.D - u, dl = Math.hypot(V.cx + V.dx * u - px, V.cy + V.dy * u - py, V.cz + V.dz * u - pz); // sd = 离主角还有几米
    const a = (dl - r - (0.25 + 0.5 * sd / V.D)) / 0.35, b = 1 - (sd - 0.3) / 0.7, k = a > b ? a : b;
    return k < 0 ? 0 : k > 1 ? 1 : k;
  }
  function obSeeBox(cx, cy, cz, w, h, d) { // 一个箱子（平台、推推墙）：沿着线取 13 个点（靠主角那头密一点），看线有没有穿过箱子
    const V = obV; let op = 1;
    for (let i = 0; i < 13; i++) { const u = i < 10 ? V.D * (0.02 + i * 0.093) : V.D - (0.35 + (i - 10) * 0.33); if (u < 0) continue; const sd = V.D - u, qx = Math.abs(V.cx + V.dx * u - cx) - w / 2, qy = Math.abs(V.cy + V.dy * u - cy) - h / 2, qz = Math.abs(V.cz + V.dz * u - cz) - d / 2;
      const dl = Math.hypot(qx > 0 ? qx : 0, qy > 0 ? qy : 0, qz > 0 ? qz : 0), a = (dl - (0.25 + 0.5 * sd / V.D)) / 0.35, b = 1 - (sd - 0.3) / 0.7, k = a > b ? a : b; if (k < op) op = k; }
    return op < 0 ? 0 : op;
  }
  function obPuds(q, cam) { // 海上的大布丁：看不到的不送去画（16 个里面多半在旁边和后面）
    const e = cam.matrixWorld.elements, M = q.m, t = Math.tan(cam.fov * 0.00872665), ax = 1 / Math.hypot(1, t * cam.aspect), ay = 1 / Math.hypot(1, t); let k = 0;
    for (let i = 0; i < q.n; i++) { const o = i * 16, r = M[o] * 0.42, dx = M[o + 12] - e[12], dy = M[o + 13] + M[o + 5] * 0.2 - e[13], dz = M[o + 14] - e[14], d = -(dx * e[8] + dy * e[9] + dz * e[10]), x = Math.abs(dx * e[0] + dy * e[1] + dz * e[2]), y = Math.abs(dx * e[4] + dy * e[5] + dz * e[6]); if (d > -r && (x - d * t * cam.aspect) * ax < r && (y - d * t) * ay < r) k |= 1 << i; }
    if (k === q.k) return; q.k = k; const im = q.im, A = im.instanceMatrix.array, C = im.instanceColor.array; let n = 0; for (let i = 0; i < q.n; i++) if (k >> i & 1) { for (let j = 0; j < 16; j++) A[n * 16 + j] = M[i * 16 + j]; for (let j = 0; j < 3; j++) C[n * 3 + j] = q.c[i * 3 + j]; n++; } im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
  }
  const obOp = (mt, op) => { const tr = op < 0.995; mt.opacity = op; if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; } }; // 换「透明 / 不透明」一定要 needsUpdate：不透明的着色器把 alpha 写死成 1，不重编的话 opacity 0.3 看起来还是实心
  const obFade = (grp, mats, op) => { if (grp) grp.visible = op > 0.03; for (const mt of mats) obOp(mt, op); };
  function ob3Pose(G, t, over, W, H, dt) { // 摆镜头和所有会动的东西（不画）。测试也用它沿着赛道走一遍，看有没有东西挡住主角
    const r3 = ob.r3; if (ob.dirty3) ob3Build(G);
    const L = ob.L, c = ob.cam || { x: 0, y: 0, z: 0 }, cam = r3.cam;
    if (over) { const a = t * 0.45; cam.position.set(c.x + Math.sin(a) * 6.5, c.y + 2.8, c.z + Math.cos(a) * 6.5); cam.lookAt(c.x, c.y + 0.9, c.z); }
    else { const k = W < H ? 1.02 : 1, fl = ob.flip || 1; cam.position.set(c.x, c.y + L.camH * k, c.z + L.camD * k * fl); cam.lookAt(c.x, c.y + 0.6, c.z - L.camD * (L.race ? 0.32 : 0.12) * fl); if (ob.shk > 0 && dt) { const s = ob.shk * ob.shk * 0.3; cam.position.x += Math.sin(t * 61) * s; cam.position.y += Math.sin(t * 73) * s; } }
    L.plats.forEach((p, i) => { if (p.mv) r3.pm[i].position.set(p.cx, p.cy - p.th / 2, p.cz); });
    if (r3.tiles) { const Tl = L.tiles, im = r3.tiles, o = r3.o; let ch = 0; for (let k = 0; k < Tl.list.length; k++) { const left = Tl.drop[k] - t, st = left <= -1.3 ? 3 : left <= 0 ? 2 : left < OB.WARN ? 1 : 0; if (st === r3.ts[k] && (st === 0 || st === 3)) continue; r3.ts[k] = st; ch = 1; const q = Tl.list[k], sz = st === 3 ? 0.0001 : Tl.s - 0.14;
      o.position.set(q.x, (st === 2 ? -left * left * 14 : st === 1 ? Math.sin(t * 40 + k) * 0.05 : 0) - 0.25, q.z); o.rotation.set(0, 0, st === 2 ? left * 0.8 : 0); o.scale.set(sz, 0.5, sz); o.updateMatrix(); im.setMatrixAt(k, o.matrix);
      im.setColorAt(k, r3.col.set(st === 1 && Math.sin(t * 22) > 0 ? 0xff5b4a : st >= 1 ? 0xffb09a : (k + Math.floor(k / Tl.m) * (Tl.m % 2 ? 0 : 1)) % 2 ? 0xf3e3c0 : 0xe2c88e)); }
      if (ch) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } }
    if (r3.disc) { const Tt = obTilt(L, t), r = Math.max(0.001, obDiscR(t)), tn = Math.tan(Tt.a); r3.nv.set(Tt.dx * tn, 1, Tt.dz * tn).normalize(); r3.disc.g.quaternion.setFromUnitVectors(r3.up, r3.nv); r3.disc.m.scale.set(r, 1, r); }
    for (const q of r3.bm) { const o = q.o; q.g.rotation.y = obBeamA(o, t); if (o.disc) { const r = obDiscR(t), k = clamp(t - 5, 0, 1); q.g.visible = k > 0 && r > 0.3; q.g.scale.set(1, Math.max(0.001, k), Math.max(0.001, r / o.len)); } }
    for (const q of r3.hm) q.g.rotation.z = obHamA(q.o, t);
    // 镜头和主角中间的东西：大锤 / 架子 / 终点门收起来，平台 / 推推墙 / 大球变半透明（还是会挡路，所以留个影子）
    const fb = ob.fb, V = obV; V.on = 0;
    if (fb && !fb.out) { const cp = cam.position, tx = fb.x, ty = fb.y + 0.5, tz = fb.z, D = Math.hypot(tx - cp.x, ty - cp.y, tz - cp.z); if (D > 1) { V.on = 1; V.cx = cp.x; V.cy = cp.y; V.cz = cp.z; V.dx = (tx - cp.x) / D; V.dy = (ty - cp.y) / D; V.dz = (tz - cp.z) / D; V.D = D; const hd = Math.hypot(cp.x - tx, cp.z - tz) || 1; V.tx = tx; V.tz = tz; V.hx = (cp.x - tx) / hd; V.hz = (cp.z - tz) / hd; } }
    for (const q of r3.hm) { const a = V.on ? obSeeH(q.o.x, q.o.z) : 1; obFade(q.g, q.mg, a); obFade(q.fr, q.mf, a); }
    if (r3.arch) obFade(r3.arch.g, r3.arch.mats, V.on ? obSeeH(V.tx, L.fin) : 1);
    for (let i = 0; i < L.plats.length; i++) { const p = L.plats[i]; obOp(r3.pm[i].material, V.on ? 0.28 + 0.72 * obSeeBox(p.cx, p.cy - p.th / 2, p.cz, p.w, p.th, p.d) : 1); }
    if (r3.ballM) { const B = ob.ball; obOp(r3.ballM.material, V.on && B ? 0.35 + 0.65 * obSeeP(B.x, B.r, B.z, B.r) : 1); }
    if (r3.ballM && ob.ball) { const B = ob.ball; r3.ballM.position.set(B.x, B.r, B.z); r3.ballM.rotation.set(B.rx, 0, B.rz); }
    if (dt) for (const id in r3.ch) if (!r3.ch[id].a) { obPerson(id, r3.ch[id]); break; }
    for (const id in r3.ch) { const ch = r3.ch[id], b = over ? ob.bots[id] : obOf(id), vis = b && !b.out && !b.hide && !(b.fall > 0); ch.g.visible = !!vis; ch.sh.visible = false; if (!vis) continue;
      ch.g.position.set(b.x, b.y, b.z); const sq = b.sq || 1, k = 1 / Math.sqrt(sq); let dy = b.yaw - (ch.yw == null ? b.yaw : ch.yw); dy = ((dy + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; ch.yw = b.yaw - dy * (dt ? Math.exp(-16 * dt) : 0); ch.g.rotation.y = ch.yw; /* 转身有一点过程，不会一格就翻过去 */
      ch.tg.scale.set(k, sq, k); ch.tg.position.y = 0.55 * sq;
      if (b.st > 0) { ch.tg.rotation.set(b.roll, 0, Math.sin(b.roll * 0.7) * 0.5); ch.tg.position.y = 0.6; } else ch.tg.rotation.set(0, 0, 0);
      if (ch.a && dt) { const a = ch.a, w = ch.w, mv = b.walk - (ch.wk || 0) > dt * 0.25; ch.wk = b.walk; const an = obAnim(G, id, b, over, mv), md = obMood(G, id, b, t, over); if (w.an !== an) { w.an = an; a.set(an); } if (w.md !== md) { w.md = md; a.face(md); }
        const hs = clamp(1 + (sq - 1) * 2.4 + (b.st > 0 ? Math.sin(t * 26) * 0.25 : mv ? Math.sin(b.walk * 26) * 0.07 : 0), 0.5, 1.8), hk = 1 / Math.sqrt(hs); w.hat.scale.set(hk, hs, hk); w.hat.rotation.z = Math.sin(t * 9 + ch.ph) * (mv ? 0.09 : 0.03); rcSee(a, ch.tg, cam, b.x, b.y + 0.6, b.z); a.tick(dt, b === ob.fb || over); }
      const gy = obGround(L, b.x, b.z, t, b.y + 0.5); if (gy > -90) { ch.sh.visible = true; ch.sh.position.set(b.x, gy + 0.05, b.z); const sc = clamp(1 - (b.y - gy) * 0.16, 0.45, 1) * ch.ss; ch.sh.scale.set(sc, sc, sc); } }
  }
  function obSim(kind, seed, n, secs, lv) { // 测试 / 调难度用：不画画面，让 n 个电脑跑一关，回传谁第几秒过关 / 掉下去
    const keepOb = ob, L = obLevel(kind, seed, n), G = { team: {}, kind, lv, round: 1 }, all = [], dt = 1 / 30, res = { fin: [], out: [], falls: 0, hits: 0, bw: null, ballZ: 0 };
    const rg = lv === 'easy' ? [0.35, 0.7, 0.76, 0.9] : lv === 'hard' ? [0.78, 0.98, 0.93, 1] : [0.5, 0.92, 0.84, 0.97];
    try {
      ob = { binp: { x: 0, y: 0, jump: 0, dive: 0 }, bw: null, ball: L.ball ? { x: 0, z: 0, vx: 0, vz: 0, r: OB.BR, rx: 0, rz: 0, sent: Infinity } : null };
      for (let i = 0; i < n; i++) { const tm = i % 2; G.team['bot' + i] = tm; const sp = L.ball ? { x: (Math.floor(i / 2) - (n / 2 - 1) / 2) * 2.4, y: 0, z: tm ? -7 : 7, yaw: tm ? 0 : Math.PI, cp: tm } : L.sp[i]; all.push({ ...obBody(sp), id: 'bot' + i, sk: rg[0] + Math.random() * (rg[1] - rg[0]), spd: rg[2] + Math.random() * (rg[3] - rg[2]), lane: (Math.random() < 0.5 ? -1 : 1) * (0.67 + Math.random() * 0.33), lane2: Math.random() * 2 - 1, th: 0 }); }
      for (let t = 0; t < secs; t += dt) { obTick(L, t); for (const b of all) { const was = b.fin || b.out; obStep(L, b, obBot(L, b, t, dt, G, b.id, all), dt, t, all); if (!was && b.fin) res.fin.push(obNum(t, 1)); if (!was && b.out) res.out.push(obNum(t, 1)); } if (L.ball) { obBallStep(G, dt, all, 0); if (ob.bw != null) { res.bw = ob.bw; res.t = obNum(t, 1); break; } } }
      all.forEach(b => { res.falls += b.falls; res.hits += b.hits; }); if (ob.ball) res.ballZ = obNum(ob.ball.z, 1);
    } finally { ob = keepOb; }
    return res;
  }
  const obTeams = ids => { const o = [...shuffle(ids.filter(id => !isBot(id))), ...shuffle(ids.filter(id => isBot(id)))], tm = {}; o.forEach((id, i) => (tm[id] = i % 2)); return tm; };
  GAMES.rush = {
    icon: '🍮', name: '布丁大闯关', sub: '8 颗布丁闯 3 关：慢的、掉下去的淘汰，最后一颗戴皇冠', tags: ['动作', '派对'], color: '#e2a94a', min: 1, max: 12, chips: false, full: true, fresh: 3,
    how: '每个人头上顶着一颗会抖的布丁，一起闯 3 关，每一关玩法随机。赛跑关：先到终点的过关，掉下去会回到存档点。生存关：掉下去就淘汰，留到最后的过关。推大球：分红蓝两队，把大球推过对面的底线，赢的那队过关。第 3 关是决赛，赢的戴皇冠。左边摇杆走路，⬆️ 跳，💨 扑（往前冲一下，撞到别人会把他撞飞）。被转转棒、大锤打到会滚好几圈。从上面跳到别人头上会弹很高。落后的人脚步会快一点。淘汰了可以丢 🍅 整还在玩的人（看到红圈就走开）。倒数的时候按跳会跳舞。人不够电脑补到 8 颗；一个人也能玩，不用网络。',
    defaults: { fill: 8, lv: 'mid' },
    settings(V) {
      const o = gopt(V, 'rush'), f = [8, 10, 12].includes(+o.fill) ? +o.fill : 8, lv = ['easy', 'mid', 'hard'].includes(o.lv) ? o.lv : 'mid';
      return `<label>电脑补到几颗布丁</label><div class="seg">${[8, 10, 12].map(n => `<button class="${f === n ? 'on' : ''}" data-opt="rush:fill:${n}">${n} 颗</button>`).join('')}</div><label>电脑厉不厉害</label><div class="seg">${[['easy', '😴 很菜'], ['mid', '🙂 普通'], ['hard', '😈 厉害']].map(([k, n]) => `<button class="${lv === k ? 'on' : ''}" data-opt="rush:lv:${k}">${n}</button>`).join('')}</div><p class="hint">3 关：第 1 关留 ${obNeed(f)} 颗，第 2 关再留一半，第 3 关决赛。一个人也能玩：电脑在你的手机上跑，不用网络（飞机上也行）。</p>`;
    },
    start(st, ids) {
      ids = ids.slice(); const o = gopt(st, 'rush'), fill = [8, 10, 12].includes(+o.fill) ? +o.fill : 8; let k = 0;
      const used = new Set(st.players.map(p => p.name)), bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); return id; }; // 名字不跟房间里原本的电脑撞
      while (ids.length < fill && ids.length < 12) ids.push(bot());
      ids = shuffle(ids); const seed = Math.floor(Math.random() * 1e9), R = obRng(seed), pool = ['spin', 'climb', 'floor', 'tilt'], pick = () => pool.splice(Math.floor(R() * pool.length), 1)[0];
      let kinds = [pick(), R() < 0.4 ? 'ball' : pick(), pick()]; // 推大球只放第 2 关（第 1 关留下的人数一定是双的）
      if (window.__jkTest && Array.isArray(window.__obKinds)) kinds = window.__obKinds.slice(0, 3);
      if (OB_K[kinds[0]].team && ids.length % 2) kinds[0] = 'spin';
      return { ids, seed, round: 1, kinds, kind: kinds[0], alive: ids.slice(), need: obNeed(ids.length), q: [], x: [], out: {}, hist: [], team: OB_K[kinds[0]].team ? obTeams(ids) : null, bw: null, win: null, rank: [], ph: 'play', lv: ['easy', 'mid', 'hard'].includes(o.lv) ? o.lv : 'mid', t0: Date.now() };
    },
    view: st => st.g, stop: obStop,
    onMsg(m) {
      if (!ob) return; const G = obG(); if (!G || G.ph !== 'play') return;
      if (m.t === 'obm' && m.id !== me.id && m.r === G.round && ob.round === G.round) { const p = ob.pos[m.id]; if (p) obNet(p, m); }
      if (m.t === 'obk' && role !== 'host' && m.r === G.round && ob.round === G.round) { const d = (m.e - fx.tk(obKey(G))) / 1000; ob.off = ob.offN ? Math.max(ob.off, d) : d; ob.offN++; } // 跟房主对钟：取最大的差（= 路上最快的那一次）
      if ((m.t === 'obf' || m.t === 'obx') && role === 'host' && m.r === G.round && G.alive.includes(m.id) && ob.round === G.round) { const k = m.t === 'obf' ? 'q' : 'x'; if (!ob.pend[k].includes(m.id) && !G.q.includes(m.id) && !G.x.includes(m.id)) ob.pend[k].push(m.id); }
      if (m.t === 'obr' && m.r === G.round && ob.round === G.round && m.by !== me.id && G.ids.includes(m.by) && G.alive.includes(m.to) && !G.alive.includes(m.by) + G.q.includes(m.by) + G.x.includes(m.by) && [m.x, m.y, m.z].every(Number.isFinite)) { const now = performance.now(), k = 'tm' + m.by; if (now - (ob[k] || -1e9) > 1500) { ob[k] = now; obTom(m); } }
      if (m.t === 'obs' && role !== 'host' && ob.ball && m.r === G.round) { const B = ob.ball; B.tx = m.x; B.tz = m.z; B.vx = m.vx; B.vz = m.vz; B.nt = performance.now(); }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over';
      const row = (id, i) => { const o = (g.out || {})[id]; return `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}${rcFunH(g, id)}</span><b>${i === 0 ? '👑 布丁王' : o ? `<small>第 ${o.r} 关淘汰</small>` : ''}</b></div>`; };
      const end = done ? `<div class="endcard ob-end" id="obEnd"><h3>👑 ${esc(obName(g.win))} 是布丁王</h3><p class="sub">${[g.ids.length + ' 颗布丁', (g.hist || []).map(h => OB_K[h.k].e + ' ' + OB_K[h.k].n).join(' → ')].filter(Boolean).join(' · ')}</p>${(g.rank || []).map(row).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="obAgain">再来一局</button><button class="btn" id="obLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const pad = inG && !done && g.alive.includes(V.you) ? '<div class="ob-pad" id="obPad"><div class="ob-joy" id="obJoy"><b id="obKnob"></b></div><div class="ob-btns"><button class="ob-b di" id="obDive"><span>💨</span><small>扑</small></button><button class="ob-b ju" id="obJump"><span>⬆️</span><small>跳</small></button></div></div>' : '';
      const spec = !done ? `<div class="ob-spec" id="obSpec"><div class="ob-who" id="obWho"><button id="obPrev" aria-label="上一个">◀</button><span id="obWhoN">👀</span><small id="obWhoS"></small><button id="obNext" aria-label="下一个">▶</button></div><div class="ob-emo" id="obEmo">${OB_EMO.map(e => `<button data-obe="${e}">${e}</button>`).join('')}<button id="obTom" class="no" aria-label="丢番茄">🍅</button></div></div>` : '';
      const hud = '<div class="ob-hud"><div class="ob-chip ob-info" id="obInfo"></div><div class="ob-chip ob-mid" id="obMid"></div><div class="ob-feed" id="obFeed"></div><div class="ob-say" id="obSay"></div><div class="ob-msg" id="obMsg"></div></div>';
      return {
        html: `<div class="cv" id="obCv">${hud}${pad}${spec}${end}</div>`,
        bind() {
          const s = obSetup(V), cv = $('#obCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); cv.classList.toggle('spec', !!s.spec && !done); cv.classList.toggle('over', done); }
          s.sayH = s.msgH = s.infoH = s.midH = s.whoH = null; s.feedDirty = 1; s.hud = 0;
          on('obAgain', lobby.start); on('obLobby', lobby.toLobby);
          const joy = $('#obJoy');
          if (joy) { const mv = e => { const b = joy.getBoundingClientRect(), jr = b.width * 0.32, dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, jr / (d || 1)), kn = $('#obKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.joy = d > 6 ? { x: dx / d * Math.min(1, d / jr), y: dy / d * Math.min(1, d / jr) } : null; };
            joy.onpointerdown = e => { e.preventDefault(); sfx.unlock(); try { joy.setPointerCapture(e.pointerId); } catch {} s.joyPid = e.pointerId; joy.classList.add('on'); mv(e); }; joy.onpointermove = e => { if (s.joyPid === e.pointerId) mv(e); }; }
          const tap = (id, f) => { const b = $(id); if (b) b.onpointerdown = e => { e.preventDefault(); sfx.unlock(); f(); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); }; };
          tap('#obJump', () => { s.jq = 1; }); tap('#obDive', () => { s.dq = 1; }); tap('#obTom', () => { const G = obG(), now = performance.now(); if (!G || !s.watch || now < s.tomT || !obCanTom(G) || !obLive()) return; if (obThrow(G, me.id, s.watch)) { s.tomT = now + OB.TOM; sfx.whoosh(); fx.vib(15); } }); tap('#obPrev', () => obWatchNext(-1)); tap('#obNext', () => obWatchNext(1));
          $$('[data-obe]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); sfx.unlock(); obCheer(b.dataset.obe); }));
          if (done) { const e = $('#obEnd'); if (e && fx.t('obOver:' + g.seed) > 3300) e.classList.add('now'); if (fx.once('obDone:' + g.seed)) { if (g.win === V.you) { sfx.big(); fx.confetti(); } else { sfx.win(); fx.confetti(40); } } }
        },
      };
    },
  };
