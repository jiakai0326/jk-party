  // ═════════ 🪢 绑在一起（2026-12-22 加）═════════
  // 侧面看的合作闯关：2–8 个人（一个人玩 = 加 2 个电脑队友），大家用一条橡皮绳串成一串，全部人走进 🚪 才过关。8 关，每关教一样东西。
  // 玩法（全部是自己设计的角色 / 关卡 / 名字）：
  //  · ◀ ▶ 走、⬆ 跳。绳子松的时候随便走，拉到最长（300）就走不动；你在走、别人站着 → 会把他拖着走（很慢）。
  //  · 可以站在别人头上（头上有人就跳不起来）。
  //  · 按住 ⬆（在空中，或者队友在你上面）= 沿着绳子爬向「站稳了的、绳子直接连着你的队友」。所以：一个人先上去 / 过去，其他人就能被拉过去。
  //  · 😋 吞：旁边（64 以内）有人就把他吞进肚子（变胖：走慢、跳矮、压得下红色大板、不怕风）。肚子里的人看得到外面，左右 = 捣乱，连按 3 下跳 = 逃出来。
  //  · 肚子里有人时：点一下 😋 = 往前吐；按住拖 = 瞄准（拖越远吐越大力），放手吐出去。被吞的人肚子里还有人也可以（一串）。
  //  · 机关：🟢 绿板（有人站着门才开）、🔴 红板（胖子才压得下，压一次就一直开）、🌬️ 风（瘦的过不去）、⛵ 会动的木板、🔑 钥匙（碰到就拿，拿的人碰大门就开）。
  //  · 有人掉到最下面 → 全队回到上一个存档点（过了一个机关就存档）。不会失败，只算时间和 ⭐。可以投票「这关重来 / 跳过这关」（房主按了马上算）。
  // 同步（最难的部分）：免费服务器 8 个人时每人 0.8 秒才能送一次（app.js NET_BUDGET），所以不做「房主算全部人」：
  //  · 每部手机自己算自己的身体（按下去马上动），绳子的拉力用「邻居最新的位置」在自己手机算；'bndm' 位置 50ms 一次（排队只留最新）。
  //  · 电脑队友、掉线的人由房主算（'bndb'）。房主换人 → 新房主从最后看到的位置接着算。
  //  · 吞：'bndx' 请求，被吞的那边说了算（位置包里的 in）；吐：'bnds'，被吐的人自己飞。压板 / 门是每部手机照看到的位置自己算；
  //    红板、钥匙、大门这种「一次性」的用 'bnde' 通知 + 房主存进 st.g.on / st.g.key。掉下去 'bnde' fall → 房主 st.g.rs + 1 → 每个人把自己搬回存档点。
  //  · 过关 / 存档点 / 时间 / 星星 / 投票都在 st.g（save），所以房主走了别人接手也不会坏。
  const BND = { G: 1750, SPD: 200, JUMP: 575, ROPE: 240, MAX: 300, K: 40, SPIT: 860, REEL: 250, EAT: 64, WIND: 300, SEND: 50, LEAD: 7, DEPTH: 420,
    SHOUT: ['跳！', '等我', '吐我！', '过来'] };
  const BND_LV = [
    { n: '绑在一起', goal: '一起走到 🚪 门口。试试按 😋 吞掉旁边的人！', par: 22 },
    { n: '踩头上墙', goal: '墙太高：一个人当垫脚，别人踩头上去。下面的按住 ⬆ 爬绳子', par: 30 },
    { n: '吞了再吐', goal: '😋 吞队友 → 按住拖着瞄准 → 放手吐上高台。其他人按住 ⬆ 爬', par: 32 },
    { n: '吐过大坑', goal: '坑太宽：把队友吐过去，其他人跳起来按住 ⬆ 被拉过去', par: 45 },
    { n: '胖子压板', goal: '🔴 红板要胖子（吞了人）才压得下。🟢 绿板要有人站着', par: 45 },
    { n: '逆风', goal: '风太大：吞一个变胖子走过去，再把其他人拉过来', par: 50 },
    { n: '等船', goal: '等木板靠岸，一起上去，别掉队。后面还有一道门', par: 55 },
    { n: '钥匙', goal: '把队友往上吐去拿 🔑，再一路闯到大门', par: 100 },
  ];
  let bnd = null;
  POS_T.add('bndm'); POS_T.add('bndb');
  (() => { const s = document.createElement('style'); s.textContent = `
#bndCv>canvas{z-index:0}
.bnd-hud{position:absolute;left:0;right:0;top:0;z-index:3;display:flex;gap:8px;align-items:flex-start;padding:6px calc(8px + env(safe-area-inset-right)) 14px calc(8px + env(safe-area-inset-left));color:#fff;pointer-events:none;background:linear-gradient(180deg,rgba(8,18,40,.78),rgba(8,18,40,.5) 70%,rgba(8,18,40,0));text-shadow:0 1px 2px #000}
.bnd-hl{flex:1;min-width:0}
#bndLv{font-weight:900;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bndGoal{font-size:12px;line-height:1.3;margin-top:2px;opacity:.95}
.bnd-hr{display:flex;align-items:center;gap:6px;font-weight:900;font-size:14px;white-space:nowrap}
.bnd-hr span{padding:2px 7px;border-radius:99px;background:rgba(0,0,0,.4)}
#bndMenuB{pointer-events:auto;border:0;width:34px;height:30px;border-radius:10px;background:rgba(255,255,255,.2);color:#fff;font-size:17px;font-weight:900;line-height:1}
#bndBelly{position:absolute;z-index:3;left:calc(8px + env(safe-area-inset-left));right:calc(8px + env(safe-area-inset-right));top:var(--bndTop,74px);display:flex;gap:5px;flex-wrap:wrap;pointer-events:none}
#bndBelly i{font-style:normal;font-size:11px;font-weight:800;color:#fff;padding:2px 8px;border-radius:99px;background:rgba(214,51,108,.85);box-shadow:0 1px 3px rgba(0,0,0,.4)}
#bndMsg{position:absolute;z-index:3;left:12%;right:12%;top:30%;text-align:center;color:#fff;font-weight:900;font-size:20px;text-shadow:0 2px 6px #000,0 0 2px #000;pointer-events:none}
#bndMsg small{display:block;font-size:13px;margin-top:4px;opacity:.95}
#bndMsg:empty{display:none}
.bnd-pad{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;justify-content:space-between;align-items:flex-end;padding:8px calc(12px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));pointer-events:none;user-select:none;-webkit-user-select:none}
.bnd-pad>*{pointer-events:auto}
#bndMove{position:relative;width:156px;height:78px;border-radius:22px;display:flex;touch-action:none;background:rgba(15,25,45,.42);border:2px solid rgba(255,255,255,.35);box-sizing:border-box;overflow:hidden}
#bndMove b{flex:1;display:flex;align-items:center;justify-content:center;font-size:30px;color:#fff;opacity:.85;pointer-events:none}
#bndMove b.on{background:rgba(255,224,138,.45);opacity:1}
.bnd-btns{position:relative;width:176px;height:150px;pointer-events:none}
.bnd-b{pointer-events:auto;position:absolute;border:0;border-radius:50%;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;line-height:1;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:0 0 0 3px rgba(255,255,255,.3),0 6px 14px rgba(0,0,0,.45),inset 0 -6px 12px rgba(0,0,0,.35)}
.bnd-b small{font-size:11px;font-weight:900;margin-top:2px;text-shadow:0 1px 2px #000;white-space:nowrap}
.bnd-b.on{transform:scale(.93);filter:brightness(1.25)}
#bndJump{right:0;bottom:0;width:92px;height:92px;font-size:34px;background:radial-gradient(circle at 40% 30%,#7fd7ff,#1c7ed6 70%,#0b3d75)}
#bndEat{right:92px;bottom:56px;width:80px;height:80px;font-size:32px;background:radial-gradient(circle at 40% 30%,#ffb3d1,#d6336c 70%,#6b1033)}
#bndEat.full{background:radial-gradient(circle at 40% 30%,#ffe08a,#f08c00 70%,#7a4100);box-shadow:0 0 0 3px #fff3b0,0 0 18px #ffd43b,inset 0 -6px 12px rgba(0,0,0,.35)}
#bndShout{position:absolute;z-index:3;left:0;right:0;bottom:calc(108px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;max-width:150px;justify-content:flex-start;gap:5px;padding:0 0 0 calc(12px + env(safe-area-inset-left));pointer-events:none}
#bndShout button{pointer-events:auto;border:0;border-radius:99px;padding:6px 9px;font:inherit;font-size:13px;font-weight:900;color:#3a2300;background:rgba(255,236,170,.92);box-shadow:0 2px 5px rgba(0,0,0,.4);touch-action:manipulation}
#bndPop{position:absolute;z-index:5;right:calc(8px + env(safe-area-inset-right));top:44px;display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:14px;background:rgba(12,20,38,.94);box-shadow:0 6px 18px rgba(0,0,0,.5)}
#bndPop button{border:0;border-radius:10px;padding:10px 12px;font:inherit;font-weight:900;font-size:14px;color:#fff;background:#33415c;text-align:left}
#bndPop small{color:#cbd5e1;font-size:11px;max-width:190px;line-height:1.35}
.bnd-card{position:absolute;z-index:6;left:50%;top:50%;transform:translate(-50%,-50%);width:min(330px,86%);max-height:88%;overflow:auto;padding:16px 16px 14px;border-radius:20px;background:rgba(14,22,42,.95);color:#fff;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.6),0 0 0 2px rgba(255,224,138,.5)}
.bnd-card h3{margin:0 0 4px;font-size:22px}
.bnd-card .bnd-st{font-size:34px;letter-spacing:4px;margin:4px 0}
.bnd-card p{margin:4px 0;font-size:13px;opacity:.92}
.bnd-card .bnd-row{display:flex;justify-content:space-between;gap:8px;font-size:13px;padding:4px 2px;border-bottom:1px solid rgba(255,255,255,.1);text-align:left}
.bnd-card .bnd-row b{white-space:nowrap}
.bnd-card .bnd-aw{margin:8px 0 2px;display:flex;flex-direction:column;gap:4px;font-size:13px;text-align:left}
.bnd-card .btn{margin-top:10px;width:100%}
.bnd-map{display:flex;flex-direction:column;gap:7px;text-align:left}
.bnd-sum{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:900}
.bnd-sum span{color:#ffd43b;background:rgba(16,24,46,.88);padding:3px 10px;border-radius:99px}
.bnd-ch{border-radius:14px;padding:5px 9px;background:linear-gradient(160deg,color-mix(in srgb,var(--c) 42%,#141d38),color-mix(in srgb,var(--c) 14%,#10182e));box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--c) 65%,transparent)}
.bnd-cht{display:flex;align-items:center;gap:6px;color:#fff;font-size:14px;line-height:1.2;min-height:30px;cursor:pointer;list-style:none;touch-action:manipulation}
.bnd-cht::-webkit-details-marker{display:none}
.bnd-cht::after{content:'▸';font-size:13px;opacity:.75}
.bnd-ch[open]>.bnd-cht{margin-bottom:7px}
.bnd-ch[open]>.bnd-cht::after{content:'▾'}
.bnd-cht>span{font-size:20px}
.bnd-cht b{white-space:nowrap}
.bnd-cht small{flex:1;min-width:0;font-size:11px;opacity:.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bnd-cht i{font-style:normal;font-weight:900;font-size:12px;color:#ffd43b;white-space:nowrap}
.bnd-cht i::before{content:'★ '}
.bnd-chg{display:grid;grid-template-columns:repeat(8,1fr);gap:5px}
.bnd-chg button{position:relative;border:0;border-radius:11px;padding:7px 0 5px;min-width:0;min-height:46px;font:inherit;color:#fff;background:rgba(255,255,255,.13);box-shadow:inset 0 -3px 0 rgba(0,0,0,.28);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;touch-action:manipulation}
.bnd-chg button b{font-size:17px;line-height:1;font-weight:900}
.bnd-chg button i{font-style:normal;font-size:9px;line-height:1.1;letter-spacing:-.5px;color:#ffe066;white-space:nowrap}
.bnd-chg button u{text-decoration:none;color:rgba(255,255,255,.3)}
.bnd-chg button em{position:absolute;top:-7px;right:-4px;font-style:normal;font-size:13px}
.bnd-chg .ok{background:var(--c)}
.bnd-chg .far{opacity:.55}
.bnd-chg .at{background:#ffe08a;color:#3a2300}
.bnd-chg .at i{color:#8a4b00;letter-spacing:0;font-weight:900}
.bnd-chg .on{outline:3px solid #fff;outline-offset:1px;opacity:1}
.bnd-pick{border-radius:16px;padding:10px 13px;margin:4px 0 10px;text-align:left;color:#fff;background:linear-gradient(135deg,var(--c),color-mix(in srgb,var(--c) 45%,#10182e))}
.bnd-pick small{display:block;font-size:12px;font-weight:900;opacity:.9}
.bnd-pick b{display:block;font-size:19px;line-height:1.25}
.bnd-pick p{margin:3px 0 0;font-size:13px;line-height:1.4}
.bnd-pick i{display:block;font-style:normal;font-size:12px;margin-top:4px;opacity:.9}
@media (max-width:480px){.bnd-chg{grid-template-columns:repeat(4,1fr)}.bnd-chg button{min-height:48px}.bnd-chg button i{font-size:11px;letter-spacing:0}}
#bndSel{position:absolute;inset:0;z-index:7;overflow:auto;-webkit-overflow-scrolling:touch;padding:calc(12px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) calc(20px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));background:rgba(8,13,28,.96);color:#fff}
#bndSel>div{max-width:640px;margin:0 auto}
.bnd-selh{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.bnd-selh b{font-size:19px}
.bnd-selh button{border:0;border-radius:10px;padding:10px 16px;font:inherit;font-weight:900;color:#fff;background:#33415c}
.bnd-3{display:flex;justify-content:center;gap:7px;margin:8px 0}
.bnd-3 div{flex:1;border-radius:12px;padding:8px 2px 7px;background:rgba(255,255,255,.07);color:rgba(255,255,255,.55);font-size:12px;line-height:1.25}
.bnd-3 div b{display:block;font-size:25px;line-height:1.15;filter:grayscale(1);opacity:.35}
.bnd-3 div.y{background:rgba(255,212,59,.17);color:#ffe9a8;box-shadow:inset 0 0 0 1.5px rgba(255,212,59,.6)}
.bnd-3 div.y b{filter:none;opacity:1}
.bnd-card .bnd-cr{color:#ffd43b;font-weight:900;font-size:15px}
.bnd-card .bnd-nx{margin-top:8px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.08);text-align:left;font-size:13px;line-height:1.4}
.bnd-card .bnd-2{display:flex;gap:8px}
.bnd-card .bnd-2 .btn{flex:1}
#bndBelly i.hint{background:rgba(255,236,170,.95);color:#3a2300;border-radius:12px;max-width:min(420px,100%);font-size:12.5px;line-height:1.35;padding:5px 10px}
#bndBelly button{pointer-events:auto;border:0;border-radius:99px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:900;color:#fff;background:#e8590c;box-shadow:0 2px 6px rgba(0,0,0,.4)}
#bndMsg .bnd-chn{display:inline-block;font-size:15px;padding:3px 13px;border-radius:99px;background:rgba(0,0,0,.5);margin-bottom:5px}
@media (orientation:landscape) and (max-height:560px){
#bndGoal{font-size:11px}
.bnd-hud{padding-bottom:8px}
#bndMove{width:140px;height:64px}
.bnd-btns{width:150px;height:118px}
#bndJump{width:76px;height:76px;font-size:28px}
#bndEat{right:78px;bottom:40px;width:66px;height:66px;font-size:26px}
.bnd-pad{padding-bottom:calc(8px + env(safe-area-inset-bottom))}
#bndShout{left:calc(170px + env(safe-area-inset-left));right:calc(170px + env(safe-area-inset-right));bottom:calc(8px + env(safe-area-inset-bottom));justify-content:center;padding:0;max-width:none;flex-wrap:nowrap}
#bndMsg{top:36%;font-size:17px}
.bnd-card{padding:10px 14px}
.bnd-card h3{font-size:18px}
.bnd-card .bnd-st{font-size:26px;margin:0}
}
`; document.head.appendChild(s); })();

  // ───── 关卡：从左到右一段一段接起来。n = 几个人（等的地方、船、门口跟着变大）。每个机关 = 一个 seg（电脑队友照 seg 的种类做事；也是存档点）─────
  function bndBuild(lv, n, v, r) { // v = 2：新的关（g_bond_lv.js），r = 第几版排法。没有 v = 更新前开的那一局，照旧的 8 关玩完
    if (v) return bndBuild2(lv, n, r);
    const L = { solids: [], plates: [], doors: [], movers: [], winds: [], signs: [], segs: [], key: null, exit: null, spawn: null, kill: 0 };
    let x = 0, fy = 0, minF = 0, maxF = 0; const pad = 96 + 14 * n, D = 1200;
    const flat = len => { L.solids.push({ x, y: fy, w: len, h: D }); x += len; };
    const lift = h => { fy -= h; minF = Math.min(minF, fy); maxF = Math.max(maxF, fy); };
    const sign = (t, dx = 0, dy = 0) => L.signs.push({ x: x + dx, y: fy + dy, t });
    const gate = (o) => { L.doors.push({ x, y: fy - 170, w: 26, h: 170, open: 0, ...o }); L.solids.push({ x: x - 6, y: fy - 900, w: 38, h: 730, frame: 1 }); return L.doors.length - 1; }; // 门 + 上面的门楼（爬不过去）
    L.solids.push({ x: -400, y: -1500, w: 400, h: 1500 + D, edge: 1 });
    L.spawn = { x: 70, y: 0 }; flat(pad + 110);
    const P = {
      hop(h) { lift(h); flat(150); },
      pit(w) { x += w; flat(170); },
      stack() { flat(pad); sign('🧍⬆🧍', -110, 0); const wx = x; lift(112); L.segs.push({ k: 'stack', bx: wx - 17, rx: wx - 17, x0: wx - pad, x1: wx + 22, ax: wx + 52, ay: fy }); flat(pad + 70); },
      tossUp() { flat(pad + 30); sign('😋➡🤮⬆', -150, 0); const wx = x; lift(150); L.segs.push({ k: 'toss', fx: wx - 70, aim: { dx: 112, up: 192 }, rx: wx - 30, x0: wx - pad, x1: wx + 20, ax: wx + 50, ay: fy }); flat(pad + 70); },
      tossGap() { flat(pad + 20); sign('🤮➡', -120, 0); const e = x; x += 185; L.segs.push({ k: 'toss', fx: e - 22, aim: { dx: 122, up: 52 }, rx: e - 20, x0: e - pad, x1: e + 185 + 14, ax: e + 185 + 46, ay: fy }); flat(pad + 70); },
      heavy() { flat(pad); sign('🔴 = 胖子', -70, 0); const hp = x + 34; flat(130); L.plates.push({ x: hp, y: fy, w: 60, heavy: 1, ch: 'h' + L.doors.length }); const di = gate({ ch: 'h' + L.doors.length, latch: 1 }); L.segs.push({ k: 'heavy', hp, di, x0: hp - pad, x1: x + 36, ax: x + 70, ay: fy }); flat(pad + 90); },
      plate() { flat(pad); sign('🟢 站着', -60, 0); const p1 = x - 50, ch = 'p' + L.doors.length; L.plates.push({ x: p1, y: fy, w: 52, ch }); flat(40); const dx = x, di = gate({ ch }); flat(110); const p2 = dx + 26 + 70; L.plates.push({ x: p2, y: fy, w: 52, ch }); L.segs.push({ k: 'plate', p1, p2, dx, di, ch, x0: p1 - pad, x1: dx + 36, ax: p2 + 52, ay: fy }); flat(pad + 90); },
      wind() { flat(pad); sign('🌬️ 胖子不怕', -90, 0); const w0 = x; flat(130); L.winds.push({ x: w0, y: fy - 300, w: 130, h: 300 }); L.segs.push({ k: 'wind', w0, w1: w0 + 130, rx: w0 - 24, x0: w0 - pad, x1: w0 + 142, ax: w0 + 172, ay: fy }); flat(pad + 80); },
      ride() { flat(pad + 40); sign('⛵ 等船', -100, 0); const ea = x, mw = 110 + 20 * n, wp = mw + 330; L.movers.push({ x0: ea, x1: ea + wp - mw, y: fy, w: mw, h: 22, pause: 3.2, spd: 110, x: ea, dx: 0 }); x += wp; L.segs.push({ k: 'ride', mi: L.movers.length - 1, ea, eb: x, x0: ea - pad, x1: x + 12, ax: x + 44, ay: fy }); flat(pad + 80); },
      key() { flat(pad + 60); sign('🤮⬆🔑', -150, 0); const fx = x - 110; L.key = { x: fx + 70, y: fy - 190 }; flat(70); const di = gate({ ch: 'lock', latch: 1, lock: 1 }); L.segs.push({ k: 'key', fx, aim: { dx: 70, up: 176 }, di, x0: fx - pad, x1: x + 36, ax: x + 70, ay: fy }); flat(pad + 90); },
      exit() { flat(50); const w = 120 + 14 * n; L.exit = { x, y: fy - 150, w, h: 150 }; L.segs.push({ k: 'exit', x0: x - 80, x1: 1e9, ex: x + w / 2, ax: x + 20, ay: fy }); flat(w + 90); },
    };
    if (lv === 0) { sign('◀ ▶ 走　⬆ 跳', -150, 0); P.hop(44); sign('😋 吞 / 吐', -90, 0); P.pit(92); lift(-44); flat(170); P.exit(); L.gag = 1; }
    else if (lv === 1) { P.stack(); P.pit(96); P.exit(); }
    else if (lv === 2) { P.tossUp(); P.hop(40); P.exit(); }
    else if (lv === 3) { P.tossGap(); P.stack(); P.exit(); }
    else if (lv === 4) { P.heavy(); P.plate(); P.exit(); }
    else if (lv === 5) { P.wind(); P.tossUp(); P.exit(); }
    else if (lv === 6) { P.ride(); P.plate(); P.exit(); }
    else { P.key(); P.tossGap(); P.wind(); P.ride(); P.exit(); }
    L.solids.push({ x, y: -1500, w: 400, h: 1500 + D, edge: 1 });
    L.W = x; L.top = minF; L.kill = maxF + BND.DEPTH;
    return L;
  }

  // ───── 状态 / 小工具 ─────
  const bndG = () => S && S.phase === 'play' && S.game === 'bond' && S.g;
  const bndKey = g => g.seed + ':' + g.lv + ':' + (g.rn || 0);
  const bndLocal = G => { G = G || bndG(); return !!G && role === 'host' && G.ids.every(id => id === me.id || isBot(id)) && S.players.every(p => p.id === me.id || p.bot || isBot(p.id)); }; // 房间里只有我 + 电脑：不用网络
  function bndSave(fn, sure) { // 一个人玩：直接改自己手机的状态（不碰服务器）；有别人：照常 save
    if (!bndLocal()) return sure ? sure(fn, () => role === 'host') : save(fn);
    const next = JSON.parse(JSON.stringify(S)); if (fn(next) === false) return Promise.resolve(false);
    S = next; render(); return Promise.resolve(true);
  }
  function bndNow(m) { if (!bnd || bnd.local) return; bcast(m); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 吞 / 吐 / 掉下去：不排队，马上送
  const bndBody = (id, x, y) => ({ id, x, y, px: x, py: y, vx: 0, vy: 0, g: false, face: 1, in: null, on: null, onX: 0, ox: 0, onM: -1, mx: 0, hw: 15, hh: 18, fly: 0, reel: null, jhT: 0, coy: 0, sq: 0, mouth: 0, wig: 0, walk: 0, wall: 0,
    ctl: { mx: 0, jp: 0, jh: 0 }, tx: x, ty: y, tvx: 0, tvy: 0, seen: performance.now(), inp: 0, ai: 0, dead: 0, cd: 0, esc: 0, escT: 0, q: 0, ais: {} });
  const bndIsAI = id => { const o = bnd.b[id]; return isBot(id) || !!(o && o.ai); };
  const bndKid = (G, id) => G.ids.find(o => bnd.b[o] && bnd.b[o].in === id) || null; // 谁在 id 的肚子里
  const bndOn = G => Object.assign({}, G.on || {}, bnd.onL);
  const bndKeyId = G => G.key || bnd.keyL || null;
  function bndMine(id) { // 这个身体是不是我这部手机在算
    if (!bnd) return false; if (bnd.local || id === me.id) return true; if (role !== 'host') return false; if (isBot(id)) return true;
    const b = bnd.b[id]; if (b && b.drv) return true; // 已经在帮他走：等他自己的手机送来才还给他
    return (!online.has(id) || awGone(id) >= 4) && (!b || performance.now() - b.seen > 4000); // 掉线、锁屏（线还连着）的人：房主先帮他走（电脑代打），不然大家被绳子拉住、也过不了关
  }
  // 重开网页：我的手机什么都不记得，会以为自己在存档点（一个人留在墙下面，房主重开连时间、电脑队友、箱子都从头算）。
  // 所以刚开的 2.5 秒一边玩一边问「我在哪里」（bndw）；别的手机把全队现在的位置和时间告诉我（bndr），我照着接。问的时候我送出去的位置带 w，别人不要信
  function bndAsk(G, now) { const R = bnd.rj; if (!R) return; if (!R.t) R.t = now; if (bnd.local || now - R.t > 2500 || !G.ids.includes(me.id)) { bnd.rj = null; return; } if (G.ph === 'play' && !(now < R.at)) { R.at = now + 400; bndNow({ t: 'bndw', id: me.id, lk: bnd.lvKey, q: bnd.rs }); } }
  function bndTell(G, m) { // 有人重开了：告诉他
    if (bnd.rj || m.lk !== bnd.lvKey || m.q !== bnd.rs || G.ph !== 'play' || m.id === me.id || !bnd.b[m.id] || !G.ids.includes(me.id)) return; const L = bnd.L, b = {}; for (const id of G.ids) if (bnd.b[id]) b[id] = bndPack(bnd.b[id]);
    bndNow({ t: 'bndr', id: me.id, to: m.id, lk: bnd.lvKey, q: bnd.rs, e: +bnd.t.toFixed(2), b, on: bnd.onL, ...(L.crates && L.crates.length ? { c: L.crates.map(C => Math.round(C.x)) } : null), ...(L.pulls && L.pulls.length ? { u: L.pulls.map(U => +U.p.toFixed(2)) } : null), ...(bnd.egg ? { g: { id: bnd.egg.id, t: bnd.egg.t, n: bnd.egg.n, j: bnd.egg.j, q: bnd.rs } } : null) });
  }
  function bndTold(G, m) { // 别人告诉我了：时间、机关、每个人的位置都照他的
    if (!bnd.rj || m.to !== me.id || m.lk !== bnd.lvKey || m.q !== bnd.rs || !m.b) return; bnd.rj = null; const L = bnd.L; if (m.e > bnd.t) { bnd.t = m.e; bnd.segT = {}; } for (const ch in m.on || {}) if (!bnd.onL[ch]) bnd.onL[ch] = m.on[ch];
    if (m.c && L.crates) m.c.forEach((v, j) => { if (L.crates[j]) L.crates[j].x = v; }); if (m.u && L.pulls) m.u.forEach((v, j) => { if (L.pulls[j]) L.pulls[j].p = v; }); if (m.g && m.g.id && L.eggs && L.eggs.length) bndEggSet(m.g);
    for (const M of L.movers) { if (M.v) M.y = bndLiftY(M, bnd.t); else M.x = bndMoverX(M, bnd.t); }
    for (const id of G.ids) { const o = bnd.b[id], p = m.b[id]; if (!o || !p || id === me.id) continue; if (bndMine(id)) bndTake(G, p, id); else if (!o.seenAny) Object.assign(o, { x: p[0], y: p[1], px: p[0], py: p[1], tx: p[0], ty: p[1], tvx: 0, tvy: 0, g: !!(p[4] & 1), dead: p[4] & 16 ? 1 : 0, in: p[5] || null, q: p[10], jc: p[11] || 0, hk: p[12] || 0 }); }
    if (m.b[me.id]) bndTake(G, m.b[me.id]); bndIndex(G);
    const all = G.ids.map(id => bnd.b[id]).filter(Boolean), lone = all.filter(o => { const p = m.b[o.id], ls = bndLinks(o); return p && !o.in && bndMine(o.id) && (p[4] & 16 || p[10] !== bnd.rs || !(p[4] & 1) || (ls.length && ls.every(q => Math.hypot(q.x - o.x, q.y - o.y) > bnd.RM + 30))); }); for (const o of lone) if (bndJoin(G, o, all.filter(q => !lone.includes(q)))) o.dead = 0; /* 他记得的那个地方不能站（死了、在半空、离太远）：站去最近的队友旁边 */
  }
  function bndJoin(G, b, os) { // 站到最近、站得稳的队友旁边。回 true = 有搬
    const cut = (bnd.L.segs[bnd.done] || {}).cut; let t = null, d = 1e9; for (const o of os) { if (!o || o === b || o.in || o.dead || !o.g || o.hk || o.on || (cut && bndGrp(bnd.G, o.id) !== bndGrp(bnd.G, b.id))) continue; /* 分两路的时候只可以去自己那一路 */ const q = Math.hypot(o.x - b.x, o.y - b.y); if (q < d) { d = q; t = o; } } if (!t) return false;
    Object.assign(b, { x: t.x, y: t.y + t.hh - b.hh - 2, vx: 0, vy: 0, on: null, onM: -1, reel: null, fly: 0, hk: 0, g: false, inv: 1, q: bnd.rs, stT: 0, aT: 0, aD: null }); b.px = b.x; b.py = b.y; b.ais = {}; return true;
  }
  function bndTake(G, p, id = me.id) { // 房主帮我走过（我锁屏 / 断线 / 重开 app）：接着他走到的地方，不要回到我不见的那个位置（会一个人留在关了的门后面）
    const o = bnd.b[id], M = p[8] ? bnd.L.movers[p[8] - 1] : null; if (!o || o.dead || p[4] & 16 || p[10] !== bnd.rs) return; const x = M ? M.x + p[9] : p[0];
    Object.assign(o, { x, y: p[1], px: x, py: p[1], vx: p[2], vy: p[3], g: !!(p[4] & 1), in: p[5] || null, on: p[6] || null, onX: p[6] && bnd.b[p[6]] ? bnd.b[p[6]].x : 0, onM: p[8] ? p[8] - 1 : -1, fly: 0, reel: null, jc: p[11] || 0, hk: p[12] || 0, hkT: 0 }); if (id === me.id) bnd.tkT = performance.now() + 1500; bndIndex(G);
  }
  const bndTkd = () => (bnd.rj ? { w: 1 } : bnd.tkT > performance.now() ? { k: 1 } : null); // 跟房主说：我已经接手了（w = 我刚重开、还不知道自己在哪里）
  function bndStop() { if (!bnd) return; cancelAnimationFrame(bnd.raf); window.removeEventListener('keydown', bnd.kd); window.removeEventListener('keyup', bnd.ku); window.removeEventListener('pointerup', bnd.pu); window.removeEventListener('pointercancel', bnd.pu); bnd = null; }
  function bndSpot(G, L, i) { const cp = G.cp || 0, s = cp > 0 && L.segs[cp - 1] ? L.segs[cp - 1] : null; return { x: (s ? s.ax : L.spawn.x) + i * 12, y: (s ? s.ay : L.spawn.y) - 18 }; }
  function bndLoad(G) { // 新的一关（或这关重来）：大家回起点
    const L = (bnd.L = bndBuild(G.lv, G.n || G.ids.length, G.v, G.r)); bnd.RP = BND.ROPE * (L.rk || 1); bnd.RM = BND.MAX * (L.rk || 1); bnd.onC = {}; bnd.cut = null; bnd.cutP = 0; bnd.hintT = 0; bnd.lvKey = bndKey(G); bnd.t = 0; bnd.acc = 0; bnd.onL = {}; bnd.keyL = null; bnd.rs = G.rs || 0; bnd.rsT = -9; bnd.segT = {}; bnd.done = 0; bnd.fx = []; bnd.say = {}; bnd.ask = {}; bnd.aim = null; bnd.eatQ = 0; bnd.jq = 0;
    bnd.gag = 0; bnd.fell = {}; bnd.egg = null; bnd.eggN = 0; bndBuildFix(G); bnd.stat = { eat: {}, ate: {} }; bnd.prevIn = {}; bnd.cam = null; bnd.msg = null; bnd.cpSent = -1; bnd.clearSent = 0; bnd.b = {};
    G.ids.forEach((id, i) => { const p = bndSpot(G, L, i); bnd.b[id] = bndBody(id, p.x, p.y); bnd.b[id].q = bnd.rs; });
    bndIndex(G);
  }
  const bndBuildFix = G => { if (bnd.L.v) bndOrdMix(G); };
  function bndRespawn(G) { // 有人掉下去：全队回存档点（每部手机搬自己算的那几个）
    bnd.rs = G.rs || 0; bnd.rst = bnd.t; bnd.egg = null; const L = bnd.L; if (L.v) for (const U of L.pulls) if (!bnd.onL[U.ch]) U.p = 0; bnd.cutP = 0; for (const k in bnd.onL) if (k[0] === '~') delete bnd.onL[k]; if (L.v) for (const T of L.tiles) T.c = T.gone = 0; bnd.onC = bndOn(G);
    G.ids.forEach((id, i) => { const b = bnd.b[id]; if (!b) return; b.in = null; b.dead = 0; if (!bndMine(id)) return; const p = bndSpot(G, L, i); Object.assign(b, { x: p.x, y: p.y, px: p.x, py: p.y, vx: 0, vy: 0, g: false, on: null, onM: -1, fly: 0, reel: null, q: bnd.rs, ais: {}, inv: 1.2, hk: 0, hkC: 0 }); });
    bnd.msg = { h: bndDeadMsg(G), until: performance.now() + 1700 }; sfx.die(); bnd.aim = null;
  }
  function bndIndex(G) { // 谁在谁肚子里 → 每个人的「最外面那个身体」、一个身体里有几个人
    const root = {}, mem = {}, mass = {};
    for (const id of G.ids) { let b = bnd.b[id], k = 0; while (b && b.in && bnd.b[b.in] && k++ < 9) b = bnd.b[b.in]; const r = b ? b.id : id; root[id] = r; (mem[r] = mem[r] || []).push(id); }
    for (const r in mem) mass[r] = mem[r].length;
    bnd.root = root; bnd.mem = mem; bnd.mass = mass;
    const L = bnd.L, segs = L.segs; let d = 0;
    while (d < segs.length - 1 && G.ids.every(id => { const o = bnd.b[root[id]]; return o && bndPast(segs[d], o); })) d++;
    bnd.done = d; if (bnd.segT[d] == null) bnd.segT[d] = bnd.t;
    bnd.hum = G.ids.some(id => !bndIsAI(id)); // 有没有真人在玩（有的话电脑先等一下，让人先试）
  }
  function bndLinks(b) { // 绳子直接连着 b 的其他身体
    const G = bnd.G, out = [];
    for (const id of bnd.mem[b.id] || [b.id]) { const i = G.ids.indexOf(id); for (const j of [i - 1, i + 1]) { const nid = G.ids[j]; if (!nid || (bnd.cut && Math.max(i, j) === bnd.cut)) continue; const r = bnd.b[bnd.root[nid]]; if (r && r !== b && !r.dead && !out.includes(r)) out.push(r); } }
    return out;
  }
  const bndSolid = (x, y, wl) => { for (const s of bnd.sol) if (!(wl && s.ow) && s.only == null && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return true; return false; };
  function bndMoverX(M, t) { const tt = (M.x1 - M.x0) / M.spd, cyc = 2 * (M.pause + tt), p = ((t % cyc) + cyc) % cyc; if (p < M.pause) return M.x0; if (p < M.pause + tt) return M.x0 + (p - M.pause) * M.spd; if (p < 2 * M.pause + tt) return M.x1; return M.x1 - (p - 2 * M.pause - tt) * M.spd; }
  function bndLiftY(M, t) { const tt = (M.y0 - M.y1) / M.spd, cyc = 2 * (M.pause + tt); if (M.ch) { const t0 = bndOn(bnd.G)[M.ch]; if (!t0) return M.y0; t = t - t0 - 0.7 + M.pause; if (t < M.pause) return M.y0; } const p = ((t % cyc) + cyc) % cyc; if (p < M.pause) return M.y0; if (p < M.pause + tt) return M.y0 - (p - M.pause) * M.spd; if (p < 2 * M.pause + tt) return M.y1; return M.y1 + (p - 2 * M.pause - tt) * M.spd; } // 升降台：要大家站上去的（ch）从站齐那一刻开始
  function bndMoverLeft(M, t) { const tt = (M.x1 - M.x0) / M.spd, cyc = 2 * (M.pause + tt), p = ((t % cyc) + cyc) % cyc; return p < M.pause ? M.pause - p : 0; } // 靠在左边还有几秒
  function bndFx(k, x, y, a) { if (bnd.fx.length < 60) bnd.fx.push({ k, x, y, a: a || 0, t: 0 }); }
  function bndSay(id, s, net) { bnd.say[id] = { s, until: performance.now() + 1700 }; if (s === BND.SHOUT[2]) bnd.ask[id] = bnd.t; if (net) bndNow({ t: 'bndq', id, s }); }

  // ───── 一步物理（1/60 秒）─────
  const bndThru = (s, b) => (s.only != null && (bndGrp(bnd.G, b.id) === s.only || b.x > s.x + s.w / 2)) || (s.shut && b.x < s.x + s.w / 2);
  function bndMoveX(b, dx) {
    if (bnd.L.v && Math.abs(dx) > 10) { const q = Math.ceil(Math.abs(dx) / 10); if (q < 60) { for (let j = 0; j < q; j++) bndMoveX(b, dx / q); return; } } // 一次拉很远（网络慢）：分小步走，才不会穿过墙和门
    b.x += dx;
    for (const s of bnd.sol) if (b.x + b.hw > s.x && b.x - b.hw < s.x + s.w && b.y + b.hh > s.y + 0.01 && b.y - b.hh < s.y + s.h) {
      if (s.ow || bndThru(s, b)) continue; // 从下面穿得过的板、只准一队过的门、只挡回头的门
      if (b.y + b.hh - s.y <= 8 && b.vy >= 0 && dx !== 0) { b.y = s.y - b.hh; continue; } // 脚差一点点：让他踩上去
      const pl = b.x + b.hw - s.x, pr = s.x + s.w - (b.x - b.hw); // 往比较浅的那边推出去（照走的方向推的话，变胖卡进墙再往回走会穿到墙的另一边）
      if (pl < pr || (pl === pr && dx > 0)) { b.x = s.x - b.hw; b.wall = 1; } else { b.x = s.x + s.w + b.hw; b.wall = -1; }
      if (!(b.fly > 0)) b.vx = 0;
    }
  }
  function bndMoveY(b, dy) {
    b.y += dy; let g = false, onM = -1;
    for (const s of bnd.sol) if (b.x + b.hw > s.x + 0.01 && b.x - b.hw < s.x + s.w - 0.01 && b.y + b.hh > s.y && b.y - b.hh < s.y + s.h) {
      if (bndThru(s, b)) continue;
      if (dy >= 0 && b.py + b.hh <= s.y + Math.max(8, dy + 2)) { b.y = s.y - b.hh; if (b.vy > 0) { if (b.vy > 520) b.sq = 1; b.vy = 0; } g = true; if (s.mi != null) onM = s.mi; }
      else if (!s.ow && dy < 0 && b.py - b.hh >= s.y + s.h - Math.max(8, 2 - dy)) { b.y = s.y + s.h + b.hh; if (b.vy < 0) b.vy = 0; }
    }
    b.g = g; b.onM = onM; if (g) b.fly = 0;
  }
  const bndFirm = o => { let k = 0; while (o && o.on && bnd.b[o.on] && k++ < 9) o = bnd.b[o.on]; return !!(o && o.g && k < 9); }; // 真的有站稳（不是踩在一个正在掉的人头上）
  const bndOldQ = o => o.q != null && o.q !== bnd.rs && bnd.t - (bnd.rst || 0) < 3; // 全队刚重来，网络慢的那个人还停在旧的地方（他的绳子先不算）
  function bndPhys(G, b, h) {
    const L = bnd.L, c = b.ctl, m = bnd.mass[b.id] || 1, fat = m > 1, mf = fat ? 0.8 : 1;
    const hw = fat ? 19 : 15, hh = fat ? 22 : 18; if (b.hh !== hh) { b.y -= hh - b.hh; b.hw = hw; b.hh = hh; }
    b.px = b.x; b.py = b.y; b.cd = Math.max(0, b.cd - h); b.fly = Math.max(0, b.fly - h); b.sq = Math.max(0, b.sq - h * 4); b.mouth = Math.max(0, b.mouth - h * 3); b.wallP = b.wall; b.wall = 0; b.inp = c.mx ? 1 : 0;
    if (c.mx) { b.face = c.mx > 0 ? 1 : -1; b.walk += h * 12; }
    if (b.onM >= 0 && L.movers[b.onM]) { b.x += L.movers[b.onM].dx; b.y += L.movers[b.onM].dy || 0; } // 站在船 / 升降台上：跟着走
    if (b.inv > 0) b.inv -= h;
    if (L.v && L.hooks.length && bndHang(G, b, h)) return;
    if (L.v) { b.nfT = Math.max(0, (b.nfT || 0) - h); if (b.on && !bndFirm(b)) { b.nf = (b.nf || 0) + h; if (b.nf > 0.4) { b.on = null; b.nf = 0; b.nfT = 0.7; b.g = false; b.coy = 0; } } else b.nf = 0; } // 踩着一个没站稳的人（网络慢的时候会互相踩着往上飞）：0.4 秒就掉下来
    if (b.on) { const o = bnd.b[b.on]; if (o && !o.in && !o.dead && o.on !== b.id && Math.abs(b.x - o.x) < b.hw + o.hw - 4 && Math.abs(b.y + b.hh - (o.y - o.hh)) < 18 && !(L.v && o.y - o.hh - b.hh < b.y - 1 && !bndFirm(o))) { b.x += o.x - b.onX; b.onX = o.x; b.y = o.y - o.hh - b.hh; b.py = b.y; b.vy = 0; b.g = true; } else { b.on = null; if (L.v) { b.g = false; if (b.ah) b.coy = 0; } } } // 站在别人头上：跟着走
    const links = L.v ? bndLinks(b).filter(o => !bndOldQ(o) && Math.hypot(o.x - b.x, o.y - b.y) < bnd.RM + 260) : bndLinks(b), headed = G.ids.some(id => { const o = bnd.b[id]; return o && o.on === b.id && !o.in && !o.dead; });
    // 按住跳 = 沿着绳子爬向站稳的邻居（他在我上面，或者我在空中）
    b.jhT = c.jh ? b.jhT + h : 0; let reel = null;
    if (c.jh && b.jhT > 0.2 && !(b.fly > 0) && !(L.v && L.hooks.length && !b.g && bndHookNear(b))) {
      let best = null; const near = L.v && links.some(o => o.g && Math.hypot(o.x - b.x, o.y - b.y) < 46); // 已经爬到一个人旁边了：不要又被另一边的人拉回去（一左一右原地抖）
      for (const o of links) { if (!o.g || (L.v && !bndFirm(o))) continue; if (near && o.y > b.y - 30 && (!c.mx || (o.x - b.x) * c.mx < -20)) continue; const d = Math.hypot(o.x - b.x, o.y - b.y); if (d > bnd.RM + 60 || d < 46 || !(o.y < b.y - 30 || (!b.g && o.y < b.y + 24) || (L.v && !b.g && c.mx && ((o.x - b.x) * c.mx > 70 || b.reel === o.id) && o.y < b.y + 110) || (L.v && !b.g && b.wallP && b.reel === o.id && o.y < b.y + 110))) continue; const sc = o.y - (Math.sign(o.x - b.x) === b.face ? (L.v && c.mx ? 90 : 20) : 0); if (!best || sc < best.sc) best = { o, sc }; }
      if (best) reel = best.o;
    }
    if (reel) { const dx = reel.x - b.x, dy = reel.y - 6 - b.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d * BND.REEL; b.vy = dy / d * BND.REEL; if (b.wallP && Math.sign(dx) === b.wallP) b.vy = -BND.REEL; b.g = false; b.on = null; b.onM = -1; b.reel = reel.id; if (Math.abs(dx) > 4) b.face = dx > 0 ? 1 : -1; }
    else {
      if (b.reel) { const o = bnd.b[b.reel]; b.reel = null; const v0 = L.v && o && o.y < b.y - 16 ? -430 : -240; if (b.vy > v0) b.vy = v0; }
      let tv = c.mx * BND.SPD * mf; if (L.v && b.g && c.mx < 0) for (const U of L.pulls) if (U.p < 1 && b.x > U.x0 && b.x < U.x1 && Math.abs(b.y + b.hh - U.y) < 8) tv *= b.x < U.x0 + 22 ? 0 : 0.04; // ⚓ 拉着绳子：走不动，只会往后挪
      if (b.g) { const a = 2600 * h; b.vx += clamp(tv - b.vx, -a, a); }
      else if (c.mx) { if (!(Math.abs(b.vx) > BND.SPD && Math.sign(tv) === Math.sign(b.vx))) { const a = (b.fly > 0 ? 500 : 1200) * h; b.vx += clamp(tv - b.vx, -a, a); } }
      else if (Math.abs(b.vx) <= BND.SPD && !(b.fly > 0)) b.vx *= Math.max(0, 1 - 2.5 * h);
      b.coy = b.g ? 0.1 : Math.max(0, b.coy - h);
      if (c.jp && b.coy > 0) {
        const air = L.v && (b.on ? !bndFirm(b) : b.hdT > 0 && !b.g); if (air && b.ah) { /* 在半空踩人只可以再跳一次，不然两个人可以一直往上飞 */ }
        else if (headed) { if (b.id === me.id && !bnd.auto) bndSay(b.id, '头上有人！'); }
        else { if (air) b.ah = 1; b.vy = -BND.JUMP * (fat ? 0.82 : 1); b.g = false; b.coy = 0; b.on = null; b.onM = -1; b.sq = 1; if (L.v && L.flips.length) b.jc = (b.jc || 0) + 1; if (b.id === me.id) sfx.pop(); }
      }
      b.vy = Math.min(1300, b.vy + BND.G * h);
    }
    c.jp = 0;
    // 绳子：240 以内是松的；240–300 有弹力；300 到底
    let pull = 0;
    if (!reel) for (const o of links) {
      const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1, s = (d - bnd.RP) / (L.rk || 1); if (s <= 0) continue;
      const ux = dx / d, uy = dy / d;
      if (b.g) {
        if (!o.g) continue; // 他吊在半空：我站着撑得住
        const T = 3.5 * Math.min(s, 60);
        if (c.mx && c.mx * ux < 0) pull += ux * T * 0.5; // 我往外走：越走越慢
        else if (!c.mx && o.inp && s > 20) pull += ux * Math.max(0, T - 70) * (fat ? 0.5 : 1); // 他在拉：我被拖着走
      } else {
        const k = BND.K * (o.g ? 1 : 0.5); b.vx += ux * k * s * h; b.vy += uy * k * s * h;
        const vr = b.vx * ux + b.vy * uy; if (vr < 0) { const dm = Math.min(1, 5 * h); b.vx -= ux * vr * dm; b.vy -= uy * vr * dm; }
      }
    }
    let wind = 0; if (!fat && !reel) for (const w of L.winds) if (b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) wind = -BND.WIND; // 风：瘦的被吹回去
    if (L.v) { if (b.g) for (const B of L.belts) if (b.x > B.x && b.x < B.x + B.w && Math.abs(b.y + b.hh - B.y) < 5) wind += B.v; if (!fat && !reel && L.curs.length) wind += bndCurAt(b.x, b.y, bnd.t); if (!fat) for (const F of L.fans) if (b.x > F.x - 4 && b.x < F.x + F.w + 4 && b.y > F.y && b.y < F.y + F.h + 20) { b.vy = Math.max(-300, b.vy - 3600 * h); if (b.vy < 0) b.g = false; } }
    bndMoveX(b, (b.vx + pull + wind) * h); bndMoveY(b, b.vy * h);
    if (L.v && b.g) for (const Q of L.springs) if (Math.abs(b.x - Q.x) < Q.w / 2 + 3 && Math.abs(b.y + b.hh - Q.y) < 6) { b.vy = -Q.v * (fat ? 0.86 : 1); b.g = false; b.on = null; b.coy = 0; b.sq = 1; Q.hit = bnd.t; bndFx('boing', Q.x, Q.y); if (b.id === me.id) { sfx.pop(); fx.vib(20); } break; }
    for (const o of links) { // 绳子到底
      const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1; if (d <= bnd.RM) continue;
      const ux = dx / d, uy = dy / d, ex = d - bnd.RM;
      if (!b.g) { const k = o.g ? 1 : 0.5; bndMoveX(b, ux * ex * k); if (L.v && reel && b.wallP && uy > 0 && ex < 50) continue; const py = b.py; b.py = b.y; bndMoveY(b, uy * ex * k); b.py = py; const vr = b.vx * ux + b.vy * uy; if (vr < 0) { b.vx -= ux * vr * k; b.vy -= uy * vr * k; } }
      else if (o.g ? c.mx * ux < 0 || ex > 40 : c.mx * ux < 0) bndMoveX(b, ux * ex * (c.mx * ux < 0 ? 1 : 0.5)); // 他吊着：我走不远，要等他爬上来
    }
    if (!b.g && b.vy >= 0 && !reel && !(b.fly > 0.9)) for (const id of G.ids) { // 掉在别人头上
      const o = bnd.b[id]; if (!o || o === b || o.in || o.dead || o.on === b.id || (b.nfT > 0 && !bndFirm(o))) continue; const top = o.y - o.hh;
      if (Math.abs(b.x - o.x) < b.hw + o.hw - 6 && b.y + b.hh >= top && b.py + b.hh <= top + 10 + Math.max(0, o.py - o.y)) { if (L.v && b.y + b.hh - top > b.vy * h + 2 && !bndFirm(o)) continue; if (b.vy > 300) b.sq = 1; b.y = top - b.hh; b.vy = 0; b.g = true; b.on = o.id; b.onX = o.x; b.fly = 0; break; }
    }
    // 碰到东西
    const on = bndOn(G), kh = bndKeyId(G);
    if (L.key && !kh && Math.abs(b.x - L.key.x) < 36 && Math.abs(b.y - L.key.y) < 42) bndEvent({ k: 'key', id: b.id });
    for (const d of L.doors) if (d.lock && !on[d.ch] && kh && bnd.root[kh] === b.id && b.x + b.hw > d.x - 8 && b.x < d.x + 40 && b.y > d.y) bndEvent({ k: 'on', ch: d.ch });
    if (fat && b.g) for (const p of L.plates) if (p.heavy && !on[p.ch] && Math.abs(b.x - p.x) < p.w / 2 + b.hw - 4 && Math.abs(b.y + b.hh - p.y) < 8) bndEvent({ k: 'on', ch: p.ch });
    if (L.coin && !on['$'] && Math.abs(b.x - L.coin.x) < 34 && Math.abs(b.y - L.coin.y) < 38) bndEvent({ k: 'on', ch: '$' });
    if (L.v) { b.hdT = b.on ? 0.3 : Math.max(0, (b.hdT || 0) - h); if (b.g && !b.on) { b.ah = 0; b.hdT = 0; } bndLost(G, b, h); bndUnstick(G, b, h); bndAlone(G, b, h); bndHurt(G, b, h); }
    if (b.y > L.kill && !b.dead) { b.dead = 1; b.fellAt = performance.now(); bndEvent({ k: 'fall', id: b.id, q: bnd.rs }); }
  }
  function bndInside(G, b, h) { // 我算的人在别人肚子里：跟着走；左右 = 捣乱，连按 3 下跳 = 逃出来
    const hd = bnd.b[bnd.root[b.id]], c = b.ctl; if (!hd || hd === b || hd.dead) { b.in = null; return; }
    b.px = b.x; b.py = b.y; b.x = hd.x; b.y = hd.y; b.vx = b.vy = 0; b.g = false; b.wig = c.mx ? 1 : 0; b.escT = Math.max(0, b.escT - h);
    if (c.jp) { c.jp = 0; b.esc = b.escT > 0 ? b.esc + 1 : 1; b.escT = 1.5; bndFx('wig', hd.x, hd.y); if (b.esc >= 3) bndOut(b, hd); }
  }
  function bndOut(b, hd) { b.in = null; b.esc = 0; b.x = hd.x; b.y = hd.y - hd.hh - 6; b.vx = (Math.random() < 0.5 ? -1 : 1) * 130; b.vy = -430; b.fly = 0.3; b.cd = 0.4; b.g = false; bndFx('spit', hd.x, hd.y, -1.57); sfx.pop(); bndSendBody(b); }

  // ───── 吞 / 吐 ─────
  function bndEat(G, b, want) { // b 吞旁边最近的人（want = 指定吞谁）
    if (b.in || b.dead || b.cd > 0 || bndKid(G, b.id)) return false;
    let best = null; for (const id of G.ids) { const o = bnd.b[id]; if (!o || o === b || o.in || o.dead || o.fly > 0.6 || (want && id !== want)) continue; const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < BND.EAT + (o.hw - 15) && (!best || d < best.d)) best = { o, d }; }
    b.mouth = 1; if (!best) return false;
    b.cd = 0.45; if (bndMine(best.o.id)) bndGoIn(G, best.o, b.id); else bndNow({ t: 'bndx', by: b.id, id: best.o.id });
    return best.o.id;
  }
  function bndGoIn(G, o, by) { // o 被 by 吞进去（o 是我算的，我说了算）
    const hd = bnd.b[by]; if (!hd || hd === o || o.in || o.dead || hd.dead || bndKid(G, by)) return false;
    let r = hd, k = 0; while (r && r.in && k++ < 9) { if (r.in === o.id) return false; r = bnd.b[r.in]; } // by 在 o 的肚子里：不可以
    if (Math.hypot(hd.x - o.x, hd.y - o.y) > BND.EAT + 90) return false;
    o.in = by; o.on = null; o.onM = -1; o.vx = o.vy = 0; o.g = false; o.reel = null; o.esc = 0; o.fly = 0; o.hk = 0; o.x = hd.x; o.y = hd.y; hd.mouth = 1; bndFx('gulp', hd.x, hd.y); sfx.eat(); if (o.id === me.id) fx.vib(40);
    bndIndex(G); bndSendBody(o); return true;
  }
  function bndSpit(G, b, ang, pw) { // ang 弧度（0 = 右、负的 = 往上），pw 0.4–1
    const kid = bndKid(G, b.id); if (!kid || b.cd > 0 || b.in || b.dead) return false;
    b.cd = 0.45; b.mouth = 1; b.face = Math.cos(ang) >= 0 ? 1 : -1; bndFx('spit', b.x, b.y, ang); sfx.whoosh(); if (b.id === me.id) fx.vib(25);
    const m = { t: 'bnds', by: b.id, id: kid, a: +ang.toFixed(3), p: +clamp(pw, 0.4, 1).toFixed(2), x: Math.round(b.x), y: Math.round(b.y - 4) };
    if (bndMine(kid)) bndFly(G, m); else bndNow(m);
    return true;
  }
  function bndFly(G, m) { const o = bnd.b[m.id]; if (!o || o.in !== m.by) return; const v = BND.SPIT * clamp(+m.p || 0.6, 0.4, 1); Object.assign(o, { in: null, x: m.x, y: m.y, px: m.x, py: m.y, vx: Math.cos(m.a) * v, vy: Math.sin(m.a) * v, fly: 1.2, g: false, on: null, onM: -1, cd: 0.3, reel: null, hk: 0 }); bndIndex(G); bndSendBody(o); }
  const bndAim = aim => { const vy = Math.sqrt(2 * BND.G * aim.up), t = vy / BND.G, vx = aim.dx / t; return { a: Math.atan2(-vy, vx), p: clamp(Math.hypot(vx, vy) / BND.SPIT, 0.4, 1) }; }; // 最高点在 (dx, up) 的抛物线

  // ───── 一次性的事：红板 / 大门 / 钥匙 / 掉下去（自己先算，房主存进 st.g）─────
  function bndEvent(e) { bndApply(e); if (bnd.local || role === 'host') bndCommit(e); else bndNow({ t: 'bnde', e, lk: bnd.lvKey }); }
  function bndApply(e) { if (e.k === 'egg') { bndEggSet(e); return; } if (e.k === 'on' && e.ch[0] === '~' && e.q !== bnd.rs) return; if (e.k === 'on' && !bnd.onL[e.ch]) { bnd.onL[e.ch] = Math.max(0.01, e.t || 1); if (e.ch === '$') { sfx.big(); bnd.msg = { h: '🥭 拿到芒果！<small>多一颗星</small>', until: performance.now() + 1700 }; if (bnd.L.coin) bndFx('hit', bnd.L.coin.x, bnd.L.coin.y); } else sfx.rope(); } if (e.k === 'key' && !bnd.keyL) { bnd.keyL = e.id; sfx.ok(); } }
  function bndCommit(e) {
    if (e.k === 'egg') return; // 星核在谁手上不用存：大家的位置包里都有带
    const lk = bnd.lvKey; let bump = false;
    if (e.k === 'fall') { const fk = e.id + ':' + e.q; if (bnd.fell[fk] || e.q !== bnd.rs) return; bnd.fell[fk] = 1; bump = bnd.t - bnd.rsT > 0.8; if (bump) bnd.rsT = bnd.t; }
    bndSave(st => { const g = st.g; if (!g || bndKey(g) !== lk || g.ph !== 'play') return false;
      if (e.k === 'on') { if ((g.on || {})[e.ch] || (e.ch[0] === '~' && e.q !== (g.rs || 0))) return false; g.on = g.on || {}; g.on[e.ch] = Math.max(0.01, e.t || 1); }
      else if (e.k === 'key') { if (g.key) return false; g.key = e.id; }
      else if (e.k === 'fall') { g.falls = g.falls || {}; g.falls[e.id] = (g.falls[e.id] || 0) + 1; g.lf = (g.lf || 0) + 1; if (bump) { g.rs = (g.rs || 0) + 1; g.ld = { id: e.id, w: e.w || 'fall', n: (g.falls[e.id] || 0) }; g.cf = (g.cf || 0) + 1; for (const k in g.on || {}) if (k[0] === '~') delete g.on[k]; } }
      else return false; }, saveOne);
  }

  // ───── 网络：送自己算的身体、收别人的 ─────
  const bndPack = o => { const M = o.onM >= 0 && bnd.L.movers[o.onM]; return [Math.round(o.x), Math.round(o.y), Math.round(o.vx), Math.round(o.vy), (o.g ? 1 : 0) | (o.face > 0 ? 2 : 0) | (o.inp ? 4 : 0) | (o.ai ? 8 : 0) | (o.dead ? 16 : 0) | (o.fly > 0 ? 32 : 0) | (o.wig ? 64 : 0) | (o.reel ? 128 : 0) | (o.mouth > 0.5 ? 256 : 0), o.in || 0, o.on || 0, o.on && bnd.b[o.on] ? Math.round(o.x - bnd.b[o.on].x) : 0, M ? o.onM + 1 : 0, M ? Math.round(o.x - M.x) : 0, o.q || 0, o.jc || 0, o.hk || 0]; };
  function bndSendBody(o) { if (!bnd || bnd.local || !bndMine(o.id)) return; if (o.id === me.id) bndNow({ t: 'bndm', id: me.id, lk: bnd.lvKey, e: +bnd.t.toFixed(2), p: bndPack(o), r: 3, ...bndTkd() }); else bndNow({ t: 'bndb', id: me.id, lk: bnd.lvKey, e: +bnd.t.toFixed(2), b: { [o.id]: bndPack(o) }, ...(bnd.rj ? { w: 1 } : null) }); }
  function bndSendAll(G) {
    if (bnd.local) return; const mineB = bnd.b[me.id];
    const cx = { ...(role === 'host' && bnd.L.crates && bnd.L.crates.length ? { c: bnd.L.crates.map(C => Math.round(C.x)) } : null), ...(role === 'host' && bnd.L.pulls && bnd.L.pulls.length ? { u: bnd.L.pulls.map(U => +U.p.toFixed(2)) } : null), ...(role === 'host' && bnd.L.multi && bnd.L.multi.some(M => M.ord && !bndOn(G)[M.ch]) ? { o: bnd.L.plates.map(p => (p.no && p.dn && p.ok ? 1 : 0)).join('') } : null), ...(bnd.egg ? { g: { id: bnd.egg.id, t: bnd.egg.t, n: bnd.egg.n, j: bnd.egg.j, q: bnd.rs } } : null) };
    if (mineB && G.ids.includes(me.id)) bcast({ t: 'bndm', id: me.id, lk: bnd.lvKey, e: +bnd.t.toFixed(2), p: bndPack(mineB), r: 3, ...cx, ...bndTkd() });
    if (role === 'host') { const pk = {}; let n = 0; for (const id of G.ids) if (id !== me.id && bndMine(id) && bnd.b[id]) { bnd.b[id].ai = 1; pk[id] = bndPack(bnd.b[id]); n++; } if (n) bcast({ t: 'bndb', id: me.id, lk: bnd.lvKey, e: +bnd.t.toFixed(2), b: pk, ...(bnd.rj ? { w: 1 } : null) }); }
  }
  function bndNetBody(G, id, p, fromHost, tk) {
    const o = bnd.b[id]; if (!o) return; if (id === me.id) { if (fromHost && tk) bndTake(G, p); return; }
    if (!fromHost && o.drv && role === 'host') { const t = performance.now(); if (!(t - o.drT < 6000)) o.drT = t; if (!tk && t - o.drT < 4000 && Math.hypot(p[0] - o.x, p[1] - o.y) > 140) return; } /* 他刚回来、还在旧的地方：先等他接手我帮他走到的位置（最多 4 秒） */ if (!fromHost) o.seen = performance.now(); else if (bndMine(id)) return; o.drv = 0; // 房主送的是他帮算的；他本人回来了会自己送
    o.seenAny = performance.now();
    const f = p[4], wasIn = o.in, M = p[8] ? bnd.L.movers[p[8] - 1] : null;
    o.tx = M ? M.x + p[9] : p[0]; o.ty = p[1]; o.tvx = p[2]; o.tvy = p[3]; o.mRel = M ? { i: p[8] - 1, x: p[9] } : null;
    o.g = !!(f & 1); o.face = f & 2 ? 1 : -1; o.inp = f & 4 ? 1 : 0; o.ai = f & 8 ? 1 : 0; o.dead = f & 16 ? 1 : 0; o.fly = f & 32 ? 0.3 : 0; o.wig = f & 64 ? 1 : 0; o.reel = f & 128 ? 1 : null; if (f & 256) o.mouth = 1;
    o.jc = p[11] || 0; o.hk = p[12] || 0; o.in = p[5] || null; o.on = p[6] || null; o.ox = p[7]; o.at = performance.now();
    if (o.in !== wasIn) { if (o.in) { const hd = bnd.b[o.in]; if (hd) { hd.mouth = 1; bndFx('gulp', hd.x, hd.y); sfx.eat(); } } bndIndex(G); }
    if ((wasIn && !o.in) || p[10] !== o.q || Math.hypot(o.tx - o.x, o.ty - o.y) > 240) { o.x = o.px = o.tx; o.y = o.py = o.ty; }
    o.q = p[10]; if (o.dead && !o.wasD) bndFx('die', o.x, o.y); o.wasD = o.dead;
  }
  function bndSmooth(G, dt, now) { // 别人的身体：往最新位置滑过去
    const k = 1 - Math.exp(-dt * 14);
    for (const id of G.ids) { const o = bnd.b[id]; if (!o || bndMine(id)) continue;
      o.px = o.x; o.py = o.y; o.sq = Math.max(0, o.sq - dt * 4); o.mouth = Math.max(0, o.mouth - dt * 3); if (o.inp) o.walk += dt * 12;
      const fat = (bnd.mass[id] || 1) > 1; o.hw = fat ? 19 : 15; o.hh = fat ? 22 : 18;
      if (o.in) { const hd = bnd.b[bnd.root[id]]; if (hd && hd !== o) { o.x = hd.x; o.y = hd.y; } continue; }
      const ob = o.on && bnd.b[o.on]; if (ob && !ob.in && o.g) { o.x += (ob.x + o.ox - o.x) * Math.min(1, k * 1.5); o.y = ob.y - ob.hh - o.hh; continue; }
      const age = Math.min(0.2, (now - (o.at || now)) / 1000), M = o.mRel && bnd.L.movers[o.mRel.i];
      const tx = M ? M.x + o.mRel.x : o.tx + o.tvx * age, ty = M && M.v && o.g ? M.y - o.hh : o.g ? o.ty : o.ty + o.tvy * age; if (M && M.v && o.g) o.y = ty;
      o.x += (tx - o.x) * k; o.y += (ty - o.y) * k;
    }
  }

  // ───── 电脑队友（也用在：掉线的人、测试的自动玩）─────
  function bndJumpAI(b) { const A = b.ais; if (b.g && !(A.jcd > 0)) { b.ctl.jp = 1; A.jcd = 0.25; } }
  function bndCrowd(b, d) { // 跳坑前：前面的人还太近（会在半空撞在一起）就等一下，最多等 1 秒
    const A = b.ais, G = bnd.G; if (bnd.L.segs[A.k] && bnd.L.segs[A.k].k === 'crumb') return false; const me2 = G.ids.indexOf(b.id); const near = G.ids.some((id, j) => { const o = bnd.b[id]; if (!o || o === b || o.in || o.dead) return false; const q = (o.x - b.x) * d; return q < 54 && (q > 3 || (q > -3 && j > me2)) && Math.abs(o.y - b.y) < 130; });
    if (!near) { A.cw = 0; return false; } if (!A.cw) A.cw = bnd.t; return bnd.t - A.cw < 1;
  }
  function bndGo(b, tx, tol, fat) { // 走去 tx：矮墙 / 小坑自己跳，太高 / 太宽就停。到了回 true
    const c = b.ctl, dx = tx - b.x, L2 = bnd.L.v; if (Math.abs(dx) <= (tol || 5)) { c.mx = 0; return true; }
    const d = dx > 0 ? 1 : -1; c.mx = d; if (L2 && bndDodge(bnd.G, b, d, tx)) return false; if (!b.g) return false;
    const hd = L2 && bnd.G.ids.some(id => { const o = bnd.b[id]; return o && o.on === b.id && !o.in && !o.dead; }), far = px => L2 && bndLinks(b).some(o => (b.x - o.x) * d > 0 && Math.abs(px - o.x) > ((bnd.L.rk || 1) < 1 ? bnd.RP + 14 : bnd.RM - 12));
    if (L2 && b.on && bnd.b[b.on] && !bnd.b[b.on].g && !hd) { bndJumpAI(b); return false; } // 在半空踩到别人：马上再跳，不要跟着他掉
    const car = b.on && bnd.b[b.on], feet = car ? car.y + car.hh : b.y + b.hh, ax = b.x + d * (b.hw + 6);
    if (bndSolid(ax, feet - 5, 1)) { let hgt = 0; while (hgt < 140 && bndSolid(ax, feet - 5 - hgt, 1)) hgt += 6; if (hgt <= (fat ? 50 : 82) && !hd) bndJumpAI(b); else c.mx = 0; return false; }
    if (!bndSolid(b.x + d * 12, feet + 5)) { // 前面没地
      for (let q = 24; q <= (fat ? 90 : 150); q += 8) { const px = b.x + d * q; if ((bndSolid(px, feet + 5) || bndSolid(px, feet + 44)) && !bndSolid(px, feet - 74, 1)) { if (hd || far(px + d * 10) || (L2 && bndCrowd(b, d))) { c.mx = 0; return false; } if (Math.abs(dx) > q - 12) bndJumpAI(b); return false; } }
      if (!(bndSolid(b.x + d * 26, feet + 100) || bndSolid(b.x + d * 26, feet + 220))) c.mx = 0; // 下面是空的：停在边上
    }
    return false;
  }
  function bndAI(G, b, h) {
    const L = bnd.L, segs = L.segs, c = b.ctl, A = b.ais, n = G.ids.length, i = G.ids.indexOf(b.id);
    c.mx = 0; c.jh = 0; A.jcd = Math.max(0, (A.jcd || 0) - h); A.ecd = Math.max(0, (A.ecd || 0) - h); A.air = b.g ? 0 : (A.air || 0) + h; A.still = b.g && Math.abs(b.vx) < 5 ? (A.still || 0) + h : 0;
    if (L.v && bnd.rs && G.ids.some(id => bnd.b[id] && bndOldQ(bnd.b[id]))) return; // 有人的手机还没重来：等他（最多 3 秒），不然绳子会把刚出发的人扯下去，一直掉
    if (L.v && bnd.rs && bnd.t - (bnd.rst || 0) < ((bnd.rs * 7 + i * 5) % 9) * 0.11) return; // 掉下去重来：每次出发的先后不一样，才不会一直照同一个样子掉
    if (b.fly > 0) return; // 被吐出去、还在飞：不乱动
    const segOf = o => { let j = 0; while (j < segs.length - 1 && bndPast(segs[j], o)) j++; return j; };
    let k = segOf(b); if (!b.g && A.k != null && segs[A.k].k === 'up') k = A.k; else A.k = k; const sg = segs[k], kd = bnd.done, kid = bndKid(G, b.id), fat = !!kid;
    const roots = G.ids.filter(id => bnd.root[id] === id && bnd.b[id] && !bnd.b[id].dead).map(id => bnd.b[id]), aiRoots = roots.filter(o => bndIsAI(o.id));
    const lead = bnd.t - (bnd.segT[kd] == null ? bnd.t : bnd.segT[kd]) > (bnd.hum ? BND.LEAD : 0.5); // 有真人：电脑先等几秒，让人先试
    const go = (tx, tol) => bndGo(b, tx, tol, fat), after = j => (segs[j].c ? segs[j].ax + (i - (n - 1) / 2) * Math.min(12, segs[j].c / n) : segs[j].ax + 10 + i * 10);
    const spitDef = () => { if (b.cd <= 0 && A.still > 0.15) bndSpit(G, b, b.face > 0 ? -1.05 : -2.09, 0.55); };
    // 第 1 关开场：两个电脑先表演一次「吞了再吐」
    if (L.gag && !bnd.gag && isBot(b.id)) {
      const bots = roots.filter(o => isBot(o.id) || (kid && o === b));
      if (bnd.t > 9 || bots.length < 2) bnd.gag = 1;
      else if (bnd.t > 1.2) { const T = bots[0], V = bots[1];
        if (b === T) { if (kid) { if (b.cd <= 0) { bndSay(b.id, '呸！', 1); bndSpit(G, b, -1.3, 0.7); bnd.gag = 1; } } else if (Math.hypot(V.x - b.x, V.y - b.y) < BND.EAT - 8) { if (A.ecd <= 0) { bndEat(G, b, V.id); A.ecd = 0.6; } } else go(V.x, 20); return; }
        if (b === V) return; }
    }
    if (bnd.egg && L.eggs.length && bndEggAI(G, b)) return;
    if (L.v && b.on && bnd.b[b.on] && b.g && (sg.k !== 'hook' || b.x < sg.wx + 8) && sg.k !== 'cur' && sg.k !== 'flip' && (A.still > 0.3 || A.off > bnd.t) && sg.k !== 'stack' && sg.how !== 'stack') { if (!(A.off > bnd.t)) { A.off = bnd.t + 0.5; A.offN = bnd.t - (A.offT || 0) < 2.5 ? (A.offN || 0) + 1 : 0; A.offT = bnd.t; } const o = bnd.b[b.on], f = o.y + o.hh, s = A.offN > 3 && A.offN % 8 > 3 ? 1 : L.dyn.length ? -1 : b.x >= o.x ? 1 : -1; /* 走了几次都下不来（绳子拉住）：换另一边 */ c.mx = bndSolid(o.x + s * 36, f + 5) ? s : -s; return; } // 站在别人头上挡着他跳：自己走下来
    // 我先过了、别人还没过：站好等（过了门的要帮后面踩板）
    if (k > kd) {
      const gs = segs[kd]; if (gs.k === 'flip') { if (kid && roots.every(o => o.g)) { spitDef(); return; } if (bndRider(G, b)) { c.mx = 0; return; } if (!b.g && !b.fly && b.x < gs.ax + 60 && Math.abs(b.y + b.hh - gs.ay) < 170) { const d = gs.ax - 8 - b.x - b.vx * 0.19; c.mx = Math.abs(d) < 6 ? 0 : d > 0 ? 1 : -1; return; } /* 刚跳过来：落在最前面那一格，不要冲到别人头上 */ if (b.on && b.g) { const o = bnd.b[b.on], f = o.y + o.hh; c.mx = bndSolid(o.x + 36, f + 5) && !bndLinks(b).some(q => b.x - q.x > 284) && !(A.still > 1.5 && A.still % 2 < 1 && bndSolid(o.x - 36, f + 5)) ? 1 : -1; return; } if (!bndFlipSwap(G, b, gs, roots)) { const w0 = bndLinks(b).filter(o => !bndPast(gs, o)); go(k > kd + 1 ? after(k - 1) : w0.length ? clamp(Math.min(...w0.map(o => o.x)) + 244, gs.ax + 25, gs.ax + 62) : gs.ax + 46 + i * 10, 4); c.jp = 0; } /* 他跳过来的时候我往里面让开，才不会落在我头上 */ return; }
      if (gs.k === 'hook') { if (kid) spitDef(); go(k > kd + 1 ? after(k - 1) : gs.ax + (bndLinks(b).some(o => !bndPast(gs, o)) ? 0 : 40 + i * 10), 6); return; } /* 别人还在红蓝板上：我不可以跳 */
      if (gs.k === 'plate' && roots.some(o => o.x < gs.dx + 26)) { const h2 = aiRoots.find(o => o.x > gs.dx + 26), held = roots.some(o => o !== b && o.g && Math.abs(o.x - gs.p2) < 24); if (h2 === b && !held) { go(gs.p2, 4); return; } }
      if (go(after(k - 1), 6) && kid && (!L.v || gs.k !== 'toss' || (A.sw = (A.sw || 0) + h) > 7 || !bndLinks(b).some(o => !bndPast(gs, o)))) spitDef(); return; // 过了大坑还含着人：等绳子那边的人也爬过来才吐，不然会把他拉回坑里
    }
    // 绳子直接连着的人已经过去、站稳了：按住跳爬过去
    const anc = (sg.k === 'stack' || sg.k === 'toss' || sg.k === 'wind') && bndLinks(b).find(o => o.g && o.x > sg.x1 + 8);
    if (anc) { const d = Math.hypot(anc.x - b.x, anc.y - b.y); if (b.g && d > bnd.RM + 20 && Math.abs(b.x - sg.rx) > 14) { go(sg.rx, 6); return; } c.jh = 1; c.mx = anc.x > b.x ? 1 : -1; if (b.g && !(anc.y < b.y - 30)) bndJumpAI(b); return; }
    if (L.v && !b.g && b.on && A.air > 1.4) { const ls = bndLinks(b), o = ls.find(o => o.g && o.x > b.x + 120) || (A.air > 2.2 && (ls.find(o => o.g && o.x > b.x + 50) || ls.find(o => o.g && o.x < b.x - 50))); if (o) { c.jh = 1; c.mx = o.x > b.x ? 1 : -1; return; } } // 脚碰到别人的头、身体又被绳子吊着，两边互相等：爬去前面那个人
    if (!b.g && A.air > 0.8) { const o = bndLinks(b).find(o => o.g && o.y < b.y + (L.v ? (b.wallP || b.reel ? 100 : -14) : 24)); if (o) { c.jh = 1; c.mx = o.x > b.x ? 1 : -1; return; } } // 吊在半空：爬回去
    const here = aiRoots.filter(o => segOf(o) === k), T = here[0] || null, humanFat = roots.some(o => !bndIsAI(o.id) && bndKid(G, o.id) && segOf(o) === k);
    const pickV = () => { if (!T) return null; const ok = o => o && o !== T && !o.dead && !o.in && segOf(o) === k, ti = G.ids.indexOf(T.id);
      const asker = roots.find(o => ok(o) && bnd.ask[o.id] > bnd.t - 6 && Math.abs(o.x - T.x) < 200); if (asker) return asker;
      for (const j of [ti + 1, ti - 1]) { const o = bnd.b[G.ids[j]]; if (ok(o) && bndIsAI(o.id)) return o; }
      return here.find(o => ok(o)) || null; };
    const feed = spot => { // T 去 spot、V 靠过来、T 吞 V。null = 不关我的事
      const V = pickV();
      if (b === T) { if (!V) { go(spot - 20, 6); return false; } if (!go(spot, 6)) return false; if (Math.hypot(V.x - b.x, V.y - b.y) < BND.EAT - 10 && A.ecd <= 0 && b.g) { if (!A.said) { A.said = 1; bndSay(b.id, '啊呜！', 1); } bndEat(G, b, V.id); A.ecd = 0.7; } return false; }
      if (V === b) { go(T.x - 16, 5); return false; }
      return null; };
    if (sg.k === 'exit') { go(sg.ex + (i - (n - 1) / 2) * 12, 4); if (kid) spitDef(); return; }
    if (L.v && bndAI2(G, b, h, { sg, k, i, n, go, after, roots, here, lead, kid, spitDef, T })) return;
    if (sg.k === 'stack') {
      const fl = sg.ay + (sg.h || 112), base = roots.find(o => o.g && !o.on && Math.abs(o.x - sg.bx) < 14 && Math.abs(o.y + o.hh - fl) < 8);
      if (kid) { spitDef(); return; }
      if (base && base !== b) {
        if (b.on === base.id) { c.mx = 1; bndJumpAI(b); A.up = 0.8; return; }
        if (A.up > 0) { A.up -= h; c.mx = 1; return; } // 刚从头上跳起来：继续往墙上走
        if (bnd.hum && !lead && !roots.some(o => !bndIsAI(o.id) && o.x > sg.x1)) { go(sg.bx - 60 - i * 8, 6); return; } // 让真人先踩
        const dx = base.x - b.x;
        if (!b.g) c.mx = clamp(dx / 10, -1, 1); else if (dx > 60 && dx < 112) { c.mx = 1; bndJumpAI(b); } else go(base.x - 88, 8);
        return;
      }
      if (base === b) { if (A.still > 0.3 && !A.said) { A.said = 1; bndSay(b.id, '踩我！', 1); } return; }
      if (T === b) go(sg.bx, 3); else go(sg.bx - 60 - i * 8, 6);
      return;
    }
    if (sg.k === 'toss' || (sg.k === 'key' && !bndKeyId(G))) {
      if (L.v && sg.k === 'toss' && !kid && b.g && !b.on && b.x > sg.fx + 62 && b.y + b.hh < sg.ay + 8) { go(after(k), 6); return; } // 已经在对面了，只是还没走够远：再走几步（不然大家互相等）
      const anyPast = sg.k === 'toss' && roots.some(o => o.x > sg.x1 + 8);
      if (kid) { if (anyPast) { spitDef(); return; } if (go(sg.fx, 6) && b.g && A.still > 0.25 && b.cd <= 0) { const a = bndAim(sg.aim); bndSpit(G, b, a.a, a.p); } return; }
      if (anyPast) { go(sg.rx - 8 - i * 6, 6); return; }
      if (humanFat || !lead) { go(sg.fx - 34 - i * 6, 6); return; }
      if (feed(sg.fx) === null) go(sg.fx - 34 - i * 6, 6); return;
    }
    if (sg.k === 'key') { go(after(k), 6); return; } // 钥匙拿到了：拿的人碰到大门就开
    if (sg.k === 'heavy') {
      if (bndOn(G)[L.doors[sg.di].ch]) { go(after(k), 6); return; }
      if (kid) { go(sg.hp, 5); return; }
      if (humanFat || !lead) { go(sg.hp - 64 - i * 6, 6); return; }
      if (feed(sg.hp - 46) === null) go(sg.hp - 64 - i * 6, 6); return;
    }
    if (sg.k === 'wind') {
      if (kid) { go(after(k), 6); return; } // 胖子不怕风
      if (roots.some(o => o.x > sg.x1 + 8)) { go(sg.rx - i * 6, 6); return; }
      if (humanFat || !lead) { go(sg.rx - 30 - i * 6, 6); return; }
      if (feed(sg.w0 - 46) === null) go(sg.rx - 30 - i * 6, 6); return;
    }
    if (sg.k === 'plate') {
      const D = L.doors[sg.di], onP = (px, not) => roots.some(o => o !== not && o.g && Math.abs(o.x - px) < 24 && Math.abs(o.y + o.hh - sg.ay) < 8), before = here.filter(o => o.x < sg.dx);
      if (kid) { spitDef(); return; }
      if (before[0] === b && (!onP(sg.p1, b) || (L.v && Math.abs(b.x - sg.p1) < 24))) { if (onP(sg.p2, null)) go(after(k), 6); else if (go(sg.p1, 4) && !A.said) { A.said = 1; bndSay(b.id, '我踩着，快过！', 1); } return; }
      if (D.open > 0.8) go(after(k), 6); else go(sg.p1 - 46 - i * 6, 6); return;
    }
    if (sg.k === 'ride') {
      const M = L.movers[sg.mi], slot = clamp(M.x + M.w / 2 + (i - (n - 1) / 2) * 12, M.x + 20, M.x + M.w - 20), onBoat = o => o.g && o.x > M.x - 4 && o.x < M.x + M.w + 4 && Math.abs(o.y + o.hh - M.y) < 10;
      if (kid) { spitDef(); return; }
      if (b.x > sg.eb - 24 && b.onM !== sg.mi) { go(after(k), 6); return; } // 已经踩到对岸
      if (b.onM === sg.mi) { if (M.x >= M.x1 - 1) go(after(k), 6); else go(slot, 4); return; }
      const docked = M.x <= M.x0 + 1 && bndMoverLeft(M, bnd.t) > 0.9, near = roots.every(o => o.x > sg.ea - 340), humOn = roots.some(o => !bndIsAI(o.id) && onBoat(o));
      if ((docked && near && (!bnd.hum || lead)) || (humOn && M.x < M.x0 + 60)) go(slot, 4); else go(sg.ea - 26 - i * 6, 6);
      return;
    }
  }
  function bndInput(G, b) { // 我自己：照按钮
    const c = b.ctl; c.mx = bnd.mv; c.jh = bnd.jh ? 1 : 0; if (bnd.jq) { c.jp = 1; bnd.jq = 0; }
    if (bnd.eatQ) { bnd.eatQ = 0; if (!b.in && !bndKid(G, b.id) && !bndEat(G, b) && b.cd <= 0) bndSay(b.id, '太远了'); }
  }

  // ───── 每一步：船 / 板 / 门 → 我算的身体 ─────
  function bndStep(G, h) {
    const L = bnd.L; bnd.t += h;
    for (const M of L.movers) { if (M.v) { const ny = bndLiftY(M, bnd.t); M.dy = ny - M.y; M.y = ny; continue; } const nx = bndMoverX(M, bnd.t); M.dx = nx - M.x; M.x = nx; }
    bndIndex(G);
    const on = bndOn(G), pressed = {};
    for (const p of L.plates) { let dn = 0; for (const id of G.ids) { const o = bnd.b[id]; if (!o || o.in || o.dead || !o.g) continue; if (Math.abs(o.x - p.x) < p.w / 2 + o.hw - 4 && Math.abs(o.y + o.hh - p.y) < 8 && (!p.heavy || (bnd.mass[id] || 1) > 1)) dn = 1; } if (dn && !p.dn && !on[p.ch]) sfx.tick(); p.dn = dn || (p.heavy && on[p.ch]) ? 1 : 0; if (dn) pressed[p.ch] = 1; }
    bndWorld(G, h);
    for (const d of L.doors) { if (d.hold) { if (pressed[d.ch]) d.tm = d.hold; else d.tm = Math.max(0, (d.tm || 0) - h); } const want = d.pull != null && !on[d.ch] ? L.pulls[d.pull].p * 0.7 : d.shut ? (on[d.ch] ? 0 : 1) : on[d.ch] || (!d.latch && (pressed[d.ch] || d.tm > 0)) ? 1 : 0; d.open += clamp(want - d.open, -h * 4, h * 5); }
    bnd.sol = bndExtraSol(L.solids.concat(L.doors.filter(d => d.open < 0.8), L.movers.map((M, i) => ({ x: M.x, y: M.y, w: M.w, h: M.h, mi: i, ow: M.ow }))));
    for (const id of G.ids) {
      const b = bnd.b[id]; if (!b || !bndMine(id)) continue;
      b.ai = isBot(id) || id !== me.id || bnd.auto ? 1 : 0; if (id !== me.id && !isBot(id) && !bnd.local) b.drv = 1;
      if (b.dead) { if (performance.now() - (b.fellAt || 0) > 1500) { b.fellAt = performance.now(); if (!bnd.local && role !== 'host') bndNow({ t: 'bnde', e: { k: 'fall', id, q: bnd.rs }, lk: bnd.lvKey }); else bndCommit({ k: 'fall', id, q: bnd.rs }); /* 房主不见、刚好换我当：那一下没有人收到，自己算（同一次只会算一次） */ } continue; }
      if (b.ai) { if (b.in || bnd.botsOff) { b.ctl.mx = 0; b.ctl.jp = 0; b.ctl.jh = 0; } else if (bnd.slop && bndSlop(b, h)) b.ctl.jp = 0; else { bndAI(G, b, h); if (bnd.L.eyes && bnd.L.eyes.length) bndEyeAI(b); if (bnd.slop) bndLate(b); } } else bndInput(G, b); // slop：只有测试会开（电脑学真人失误），看大概会掉几次
      // botsOff：测试用，电脑先不动
      if (b.in) bndInside(G, b, h); else bndPhys(G, b, h);
    }
  }

  // ───── 房主：存档点、过关、下一关（都写进 st.g）─────
  const bndPar = (G, lv) => (G.v ? Math.round((BND_PAR[lv] || 120) * (1 + 0.08 * Math.max(0, (G.n || G.ids.length) - 4))) : BND_LV[lv].par * (1 + 0.1 * Math.max(0, (G.n || G.ids.length) - 3)));
  const bndStars = (G, lv, t) => (t <= bndPar(G, lv) ? 3 : t <= bndPar(G, lv) * 1.8 ? 2 : 1);
  const bndInExit = (G, id) => { const o = bnd.b[bnd.root[id]], E = bnd.L.exit; return !!(o && E && !o.dead && o.x > E.x && o.x < E.x + E.w && o.y > E.y - 40); };
  function bndMutNext(st, skip) { // 下一关（skip = 跳过这关，0 颗星）
    const g = st.g; g.res = g.res || []; if (skip) g.res[g.lv] = { t: 0, s: 0, skip: 1 };
    if (!g.v) for (let j = g.l0 || 0; j < g.lv; j++) if (!g.res[j]) g.res[j] = { t: 0, s: 0, skip: 1 };
    g.vote = {}; g.on = {}; g.key = null; g.cp = 0; g.rs = 0; g.lf = 0; g.cf = 0; g.rn = g.v ? (g.rn || 0) + 1 : 0; g.tt = 0;
    if (g.lv >= bndCnt(g) - 1 || (g.v && g.lv % 8 === 7)) { /* 一章打完：结算一次 */ g.ph = 'over'; const hum = g.ids.filter(id => !isBot(id)); if (g.res.some(r => r && !r.skip) && hum.length) awardTeam(st, hum, 2); return; }
    g.lv++; if (g.v) for (const id in g.falls) delete g.falls[id]; g.ph = 'play';
    for (const p of st.players) if (!p.bot && !isBot(p.id) && isOn(p.id) && !g.ids.includes(p.id) && g.ids.length < 8) g.ids.push(p.id); // 中途进来的人：下一关一起绑上
    g.n = g.ids.length;
  }
  function bndMutRestart(st) { const g = st.g; g.vote = {}; g.on = {}; g.key = null; g.cp = 0; g.rs = 0; g.lf = 0; g.cf = 0; g.rn = (g.rn || 0) + 1; g.ph = 'play'; }
  function bndMutGo(st, lv) { const g = st.g; if (lv >= 40) g.r = 3; g.lv = clamp(lv, 0, bndCnt(g) - 1); g.tt = 0; bndMutRestart(st); for (const id in g.falls) delete g.falls[id]; } // 房主选关
  function bndWarp(lv) { if (role === 'host') bndSave(st => { const g = st.g; if (!g || !g.v || g.ph === 'over') return false; bndMutGo(st, lv); }, saveSure); }
  function bndEnd() { if (role === 'host') bndSave(st => { const g = st.g; if (!g || g.ph !== 'play') return false; g.ph = 'over'; const hum = g.ids.filter(id => !isBot(id)); if ((g.res || []).some(r => r && !r.skip) && hum.length) awardTeam(st, hum, 2); }, saveSure); } // 收工：看成绩
  function bndVote(kind) { // 投票：这关重来 / 跳过（房主按了马上算；其他人过半才算）
    const lk = bnd && bnd.lvKey; if (!lk) return;
    bndSave(st => { const g = st.g; if (!g || bndKey(g) !== lk || g.ph !== 'play') return false; g.vote = g.vote || {}; const v = (g.vote[kind] = g.vote[kind] || {}); v[me.id] = 1;
      const hum = g.ids.filter(id => !isBot(id) && isOn(id)), yes = hum.filter(id => v[id]).length;
      if (role === 'host' || yes > hum.length / 2) { if (kind === 'skip') bndMutNext(st, true); else bndMutRestart(st); } });
  }
  function bndNextLv() { const lk = bnd.lvKey; bndSave(st => { const g = st.g; if (!g || bndKey(g) !== lk || g.ph !== 'clear') return false; bndMutNext(st, false); }, saveSure); }
  function bndHost(G) {
    const lk = bnd.lvKey;
    for (const id of G.ids) { const o = bnd.b[id]; if (!o) continue; const was = bnd.prevIn[id] || null; if (o.in && o.in !== was) { bnd.stat.eat[id] = (bnd.stat.eat[id] || 0) + 1; bnd.stat.ate[o.in] = (bnd.stat.ate[o.in] || 0) + 1; } bnd.prevIn[id] = o.in; } // 谁被吞了几次
    if (G.ph === 'clear') { if (fx.t('bndc:' + lk) > (bnd.speed > 1 ? 250 : G.v ? 8000 : 5000) && fx.once('bndn:' + lk)) bndNextLv(); return; }
    if (G.ph !== 'play') return;
    if (!bnd.local) { const on = G.on || {}; for (const ch in bnd.onL) if (ch[0] !== '~' && !on[ch] && fx.t('bndrt:' + lk + ch) > 3000 && fx.once('bndre:' + lk + ch)) bndCommit({ k: 'on', ch, t: bnd.onL[ch] }); if (bnd.keyL && !G.key && fx.t('bndrt:' + lk + '/key') > 3000 && fx.once('bndre:' + lk + '/key')) bndCommit({ k: 'key', id: bnd.keyL }); } // 上一个房主不见的那几秒，别人踩到的板 / 拿到的钥匙没有存：接手的人补存
    let cpN = bnd.done; while (cpN > 0 && bnd.L.segs[cpN - 1].cp === 0) cpN--; // 有些地方不存档
    if (cpN > (G.cp || 0) && bnd.cpSent < cpN) { const cp = (bnd.cpSent = cpN); bndSave(st => { const g = st.g; if (!g || bndKey(g) !== lk || (g.cp || 0) >= cp) return false; g.cp = cp; g.cf = 0; }, saveSure); } // 全部人过了一个机关：存档
    if (!bnd.clearSent && G.ids.every(id => bndInExit(G, id) && bnd.b[bnd.root[id]].g)) {
      bnd.clearSent = 1; const t = +bnd.t.toFixed(1), got = bndOn(G)['$'] ? 4 : 0, stat = bnd.stat; bnd.stat = { eat: {}, ate: {} };
      bndSave(st => { const g = st.g; if (!g || bndKey(g) !== lk || g.ph !== 'play') return false; g.res = g.res || []; const b = 1 | (t <= bndPar(g, g.lv) ? 2 : 0) | got | (g.lf ? 0 : 8); g.res[g.lv] = g.v ? { t, s: bndSc(b), b, f: g.lf || 0 } : { t, s: bndStars(g, g.lv, t), f: g.lf || 0 }; g.fa = g.fa || {}; if (g.v) for (const id in g.falls || {}) g.fa[id] = (g.fa[id] || 0) + g.falls[id]; g.ph = 'clear';
        g.eat = g.eat || {}; g.ate = g.ate || {}; for (const id in stat.eat) g.eat[id] = (g.eat[id] || 0) + stat.eat[id]; for (const id in stat.ate) g.ate[id] = (g.ate[id] || 0) + stat.ate[id]; }, saveSure);
    }
  }

  // ───── 每一帧 ─────
  function bndFrame() {
    const G = bndG(); if (!G || !bnd) return; bnd.G = G; bnd.local = bndLocal(G);
    const now = performance.now(), dt = Math.min(0.1, (now - bnd.last) / 1000); bnd.last = now;
    if (bnd.lvKey !== bndKey(G)) bndLoad(G);
    if ((G.rs || 0) !== bnd.rs) bndRespawn(G);
    if (G.ph === 'play') {
      bnd.acc += dt * (bnd.local ? bnd.speed : 1); let nmax = bnd.local ? 6 * bnd.speed : 6;
      while (bnd.acc >= 1 / 60 && nmax-- > 0) { bnd.acc -= 1 / 60; bndStep(G, 1 / 60); }
      if (bnd.acc > 0.1) bnd.acc = 0;
    } else bndIndex(G);
    bndSmooth(G, dt, now);
    if (bnd.aim && bnd.aim.src === 'key') { const A = bnd.aim, K = bnd.keys, rt = Math.cos(A.a) >= 0; if ((K.l && rt) || (K.r && !rt)) A.a = -Math.PI - A.a; A.a = clamp(A.a + ((K.dn ? 1 : 0) - (K.u ? 1 : 0)) * dt * 1.8 * (Math.cos(A.a) >= 0 ? 1 : -1), -Math.PI, 0); A.p = 0.8; } // 键盘瞄准：W S 调高低
    bndNote(G);
    bndAsk(G, now); if (bnd.local || (role === 'host' && !bnd.rj)) bndHost(G);
    if (!bnd.local && now - (bnd.sent || 0) >= BND.SEND && G.ph === 'play') { bnd.sent = now; bndSendAll(G); }
    for (const f of bnd.fx) f.t += dt; bnd.fx = bnd.fx.filter(f => f.t < 0.6);
    bndDraw(G, now, dt); bndHud(G, now);
  }

  // ───── 画面 ─────
  const bndFmt = t => { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  // 画面（bndBlob、bndDraw）在 skin_bond.js
  function bndHud(G, now) {
    const set = (id, h) => { const e = document.getElementById(id); if (e && e.__bnd !== h) { e.__bnd = h; e.innerHTML = h; } };
    const n = G.ids.length, inN = G.ids.filter(id => bndInExit(G, id)).length, meB = bnd.b[me.id], kid = meB ? bndKid(G, me.id) : null;
    set('bndTime', '⏱ ' + bndFmt(bnd.t)); set('bndExit', `🚪 ${inN}/${n}`);
    const chips = []; for (const id of G.ids) { const o = bnd.b[id]; if (o && o.in) chips.push(`<i>🫃 ${esc(pname(o.in).slice(0, 5))} 吞了 ${esc(pname(id).slice(0, 5))}</i>`); }
    const kh = bndKeyId(G); if (kh && bnd.L.key && !bndOn(G).lock) chips.push(`<i style="background:rgba(240,140,0,.9)">🔑 在 ${esc(pname(kh).slice(0, 5))} 身上</i>`);
    const hum = G.ids.filter(id => !isBot(id) && isOn(id)).length; for (const [k, t] of [['skip', '⏭ 想跳过'], ['re', '↺ 想重来']]) { const c = Object.keys((G.vote || {})[k] || {}).length; if (c) chips.push(`<i style="background:rgba(51,65,92,.92)">${t} ${c}/${hum}</i>`); }
    if (G.v && G.ph === 'play') {
      const L = bnd.L, hk = bndKey(G) + '|' + bnd.done; if (bnd.hk !== hk) { bnd.hk = hk; bnd.hkT = now; }
      if (L.dark) { const lp = bndLamp(G); chips.unshift(`<i style="background:rgba(255,212,59,.95);color:#3a2300">🔦 ${lp === me.id ? '你拿灯！带大家走' : esc(pname(lp).slice(0, 5)) + ' 拿灯，跟着他'}</i>`); }
      if (bnd.cut && meB) chips.unshift(bndGrp(G, me.id) ? '<i style="background:#2f6fe0;font-size:13px">🔵 你走下面</i>' : '<i style="background:#e03e4c;font-size:13px">🔴 你走上面</i>');
      const os = L.segs[bnd.done]; if (os && os.ord && !bndOn(G)[os.ch]) { const s = bndSeer(G, os); chips.unshift(s === me.id ? '<i style="background:#ffd24a;color:#3a2300;font-size:13px">👀 只有你看到号码！喊给大家听</i>' : bndSeeNo(G, os) ? '<i style="background:#ffd24a;color:#3a2300">🔢 照号码踩：1 先上</i>' : `<i style="background:#7a4fe0;font-size:13px">👂 ${esc(pname(s).slice(0, 5))} 看到号码，听他喊</i>`); }
      if (bnd.egg && L.eggs.length) { const mine = bnd.egg.id === me.id, lf = Math.max(0, Math.ceil(L.eggs[bnd.egg.j].T - (bnd.t - bnd.egg.t))); chips.unshift(mine ? `<i style="background:${lf < 3 ? '#e0243c' : '#f08a00'};font-size:13px">☄️ 在你手上 ${lf}！快碰队友</i>` : `<i style="background:#2b6fc4">☄️ 在 ${esc(pname(bnd.egg.id).slice(0, 5))} 手上 ${lf}</i>`); }
      if ((G.cf || 0) >= 3 || now - bnd.hkT > 75000) chips.push(`<i class="hint">💡 ${BND_L2[G.lv].h}</i>`);
      if ((G.cf || 0) >= 7) chips.push(`<button data-bndskip="1">太难了？${role === 'host' ? '跳过这关' : '投票跳过'} ⏭</button>`);
    }
    set('bndBelly', chips.join(''));
    let msg = ''; if (bnd.msg && bnd.msg.until > now) msg = bnd.msg.h; else if (meB && meB.in) msg = `你在 ${esc(pname(meB.in))} 的肚子里<small>◀ ▶ 捣乱 · 连按 3 下 ⬆ 逃出来</small>`; else if (G.ph === 'play' && bnd.t < 2.4) msg = G.v ? `<span class="bnd-chn" style="background:${BND_CH[Math.floor(G.lv / 8)].c}">${BND_CH[Math.floor(G.lv / 8)].i} 第 ${Math.floor(G.lv / 8) + 1} 章 · ${BND_CH[Math.floor(G.lv / 8)].n}</span><br>第 ${G.lv + 1} 关 · ${bndLvs(G)[G.lv].n}` : `第 ${G.lv + 1} 关 · ${bndLvs(G)[G.lv].n}`;
    set('bndMsg', msg);
    const eb = document.getElementById('bndEat'); if (eb) { const st = meB && meB.in ? 'in' : kid ? 'full' : ''; if (eb.__st !== st) { eb.__st = st; eb.classList.toggle('full', st === 'full'); eb.innerHTML = st === 'in' ? '<span>😵</span><small>在肚子里</small>' : st === 'full' ? '<span>🤮</span><small>点 = 吐 · 拖 = 瞄</small>' : '<span>😋</span><small>吞</small>'; } }
    const cvE = document.getElementById('bndCv'), hud = cvE && cvE.querySelector('.bnd-hud'); if (hud && now - (bnd.hudAt || 0) > 500) { bnd.hudAt = now; cvE.style.setProperty('--bndTop', hud.offsetHeight - 6 + 'px'); }
  }

  // ───── 按钮 ─────
  function bndMvSync() { const K = bnd.keys; bnd.mv = (K.r ? 1 : 0) - (K.l ? 1 : 0) || bnd.tmv || 0; bnd.jh = !!(K.j || bnd.tj != null); }
  function bndEatDown(src, pid, x, y) {
    const G = bndG(), b = G && bnd.b[me.id]; if (!b || b.dead || b.in || G.ph !== 'play' || bnd.auto) return;
    if (bndKid(G, me.id)) bnd.aim = { src, pid, x0: x, y0: y, a: b.face > 0 ? -0.96 : -(Math.PI - 0.96), p: 0.7 }; else bnd.eatQ = 1;
  }
  function bndEatUp() { const G = bndG(), A = bnd.aim; bnd.aim = null; if (G && A && bnd.b[me.id]) bndSpit(G, bnd.b[me.id], A.a, A.p); }
  function bndShout(s) { const now = performance.now(); if (now - (bnd.shoutAt || 0) < 700 || !bnd.b[me.id]) return; bnd.shoutAt = now; bndSay(me.id, s, 1); sfx.pop(); }
  function bndPop() {
    const cv = $('#bndCv'), old = $('#bndPop'); if (old) { old.remove(); return; } if (!cv) return;
    const d = document.createElement('div'); d.id = 'bndPop'; d.innerHTML = `<button id="bndRe">↺ 这关重来</button><button id="bndSkip">⏭ 跳过这关</button>${role === 'host' && bnd.G && bnd.G.v ? '<button id="bndPickB">🗺️ 选关</button><button id="bndEndB">🏁 收工看成绩</button>' : ''}<small>${role === 'host' ? '你是房主：按了马上算' : '过半的人按了才算'}</small>`; cv.appendChild(d); if ($('#bndPickB')) { $('#bndPickB').onclick = () => { d.remove(); bndSelOpen(); }; $('#bndEndB').onclick = () => { d.remove(); bndEnd(); }; }
    $('#bndRe').onclick = () => { d.remove(); bndVote('re'); }; $('#bndSkip').onclick = () => { d.remove(); bndVote('skip'); };
  }
  function bndSelOpen() { // 房主：玩到一半选关
    const cv = $('#bndCv'), G = bndG(); if (!cv || !G || $('#bndSel')) return; const d = document.createElement('div'); d.id = 'bndSel';
    d.innerHTML = `<div><div class="bnd-selh"><b>🗺️ 去哪一关</b><button id="bndSelX">✕ 不换</button></div>${bndMap(G.lv, i => `data-bndgo="${i}"`)}</div>`; cv.appendChild(d); bnd.sel = 1; const off = () => { bnd.sel = 0; d.remove(); }; $('#bndSelX').onclick = off;
    d.onclick = e => { const q = e.target.closest('[data-bndgo]'); if (q) { off(); bndWarp(+q.dataset.bndgo); } };
  }
  function bndCards(g, host) { // 过关 / 一章打完的卡（新的 40 关）
    const res = g.res || [], ch = Math.floor(g.lv / 8), C = BND_CH[ch];
    if (g.ph === 'clear') {
      const r = res[g.lv] || { s: 1, t: 0, b: 1 }, b = r.b || 1, last = g.lv % 8 === 7, nx = BND_L2[g.lv + 1], par = bndPar(g, g.lv);
      return `<div class="bnd-card" id="bndClear"><h3>🎉 第 ${g.lv + 1} 关过了！</h3><div class="bnd-3"><div class="y"><b>⭐</b>过关</div><div class="${b & 2 ? 'y' : ''}"><b>⭐</b>${bndFmt(par)} 内</div><div class="${b & 4 ? 'y' : ''}"><b>⭐</b>拿到 🥭</div></div><p>用时 ${bndFmt(r.t)}${r.f ? ` · 掉下去 ${r.f} 次` : ''}</p>${b & 8 ? '<p class="bnd-cr">👑 没有人掉下去！</p>' : ''}${last ? `<div class="bnd-nx"><b>${C.i} 第 ${ch + 1} 章打完了！</b></div>` : `<div class="bnd-nx"><b>下一关：${esc(nx.n)}</b><br>${esc(nx.goal)}</div>`}${host ? `<div class="bnd-2"><button class="btn" id="bndSame">↺ 再挑战</button><button class="btn gold" id="bndNext">${last ? '看成绩 🏆' : '下一关 ▶'}</button></div>` : '<p>马上去下一关…</p>'}</div>`;
    }
    const rs = res.map((r, j) => [r, j]).filter(x => x[0]), ok = rs.filter(x => !x[0].skip), stars = ok.reduce((s, x) => s + x[0].s, 0), tt = ok.reduce((s, x) => s + x[0].t, 0), fa = { ...(g.fa || {}) }; if (!(res[g.lv] && !res[g.lv].skip)) for (const id in g.falls || {}) fa[id] = (fa[id] || 0) + g.falls[id];
    const topOf = o => { const e = Object.entries(o || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0]; return e ? `${esc(pname(e[0]))}（${e[1]} 次）` : '没有人'; }, fin = g.lv % 8 === 7 && res[g.lv], all = fin && g.lv === bndCnt(g) - 1 && !res[g.lv].skip, nc = fin && g.lv < bndCnt(g) - 1 ? g.lv + 1 : -1;
    return `<div class="bnd-card" id="bndOver"><h3>${all ? `👑 你们走完全部 ${BND_BUILT} 关！` : fin ? `${C.i} 第 ${ch + 1} 章打完！` : `🪢 今天过了 ${ok.length} 关`}</h3><div class="bnd-st">⭐ ${stars}<small style="font-size:14px;letter-spacing:0"> / ${Math.max(1, rs.length) * 3}</small></div><p>总时间 ${bndFmt(tt)} · ${g.ids.length} 个人绑在一起</p>
      ${nc >= 0 ? `<div class="bnd-nx"><b>${BND_CH[ch + 1].i} 第 ${ch + 2} 章：${BND_CH[ch + 1].n}</b><br>${BND_CH[ch + 1].s}</div>` : ''}${host ? `<div class="bnd-2"><button class="btn" id="bndLobby">回大厅</button><button class="btn gold" id="bndAgain">${nc >= 0 ? '下一章 ▶' : all ? '再走一次' : '继续玩 ▶'}</button></div>` : '<p>等房主按继续</p>'}
      <div class="bnd-aw"><span>🕳️ 害大家最多：<b>${topOf(fa)}</b></span><span>🫃 被吞最多：<b>${topOf(g.eat)}</b></span><span>😋 最爱吞人：<b>${topOf(g.ate)}</b></span></div>
      ${rs.map(([r, j]) => `<div class="bnd-row"><span>${j + 1} ${esc(BND_L2[j].n)}</span><b>${r.skip ? '跳过' : (r.b & 8 ? '👑 ' : '') + '⭐'.repeat(r.s) + ' ' + bndFmt(r.t)}</b></div>`).join('')}</div>`;
  }
  function bndSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (bnd && bnd.key === key) return bnd; bndStop();
    bnd = { key, canvas: document.createElement('canvas'), b: {}, L: null, lvKey: '', t: 0, acc: 0, last: performance.now(), keys: {}, mv: 0, tmv: 0, tj: null, jh: false, jq: 0, eatQ: 0, aim: null, fx: [], say: {}, ask: {}, onL: {}, keyL: null, rs: 0, speed: 1, auto: 0, local: false, root: {}, mem: {}, mass: {}, sol: [], segT: {}, done: 0, stat: { eat: {}, ate: {} }, prevIn: {}, fell: {}, rj: { at: 0 } };
    bnd.kd = e => { const k = (e.key || '').toLowerCase(); if (e.repeat || !bnd) return; const aimK = bnd.aim && bnd.aim.src === 'key';
      if (k === 'a' || k === 'arrowleft') bnd.keys.l = 1; else if (k === 'd' || k === 'arrowright') bnd.keys.r = 1;
      else if (k === 'w' || k === 'arrowup' || k === ' ') { e.preventDefault(); if (aimK) bnd.keys.u = 1; else { bnd.keys.j = 1; bnd.jq = 1; } }
      else if (k === 's' || k === 'arrowdown') { if (aimK) e.preventDefault(); bnd.keys.dn = 1; }
      else if (k === 'j' || k === 'k') bndEatDown('key');
      bndMvSync(); };
    bnd.ku = e => { const k = (e.key || '').toLowerCase(); if (!bnd) return;
      if (k === 'a' || k === 'arrowleft') bnd.keys.l = 0; else if (k === 'd' || k === 'arrowright') bnd.keys.r = 0; else if (k === 'w' || k === 'arrowup' || k === ' ') { bnd.keys.j = 0; bnd.keys.u = 0; } else if (k === 's' || k === 'arrowdown') bnd.keys.dn = 0;
      else if ((k === 'j' || k === 'k') && bnd.aim && bnd.aim.src === 'key') bndEatUp();
      bndMvSync(); };
    // 重画时按钮会被换掉：手指放开一律在 window 收
    bnd.pu = e => { if (!bnd) return; if (bnd.mvPid === e.pointerId) { bnd.mvPid = null; bnd.tmv = 0; document.querySelectorAll('#bndMove b').forEach(x => x.classList.remove('on')); } if (bnd.tj === e.pointerId) { bnd.tj = null; const j = $('#bndJump'); if (j) j.classList.remove('on'); } if (bnd.aim && bnd.aim.src === 'ptr' && bnd.aim.pid === e.pointerId) bndEatUp(); bndMvSync(); };
    window.addEventListener('keydown', bnd.kd); window.addEventListener('keyup', bnd.ku); window.addEventListener('pointerup', bnd.pu); window.addEventListener('pointercancel', bnd.pu);
    const loop = () => { if (!bnd || bnd.key !== key) return; try { bndFrame(); } catch (e) { if (!bnd.err) { bnd.err = 1; console.error(e); } } bnd.raf = requestAnimationFrame(loop); }; bnd.raf = requestAnimationFrame(loop);
    return bnd;
  }

  GAMES.bond = {
    icon: '🪢', name: '绑在一起', sub: '大家绑一条绳子闯 72 关：踩头、吞队友、躲岩浆、抓吊环、传星核', tags: ['合作', '动作'], color: '#f08c00', min: 1, max: 8, chips: false, full: true,
    how: '全部人绑在一条橡皮绳上，要全部人走进 🚪 才过关。一共 72 关、9 章，越来越难；进度会记住，明天可以接着玩。◀ ▶ 走，⬆ 跳，可以站在别人头上。按住 ⬆ = 沿着绳子爬向站稳的队友（他在你上面，或者你在半空）。😋 = 把旁边的人吞进肚子：你会变胖（走慢、跳矮，但压得下 🔴 红板、风吹不动）。肚子里有人时点一下 😋 = 往前吐；按住拖 = 瞄准，放手把他吐上高台、吐过大坑。被吞的人连按 3 下 ⬆ 逃出来。每一章有新机关：碎板、输送带、压扁机、大箱子、升降台、喷火、弹床、岩浆、关灯、剪断绳子分两路走、会换方向的海流、谁一跳就换色的板、只有一个人看得到的号码、吊环、烫手的星核。有人碰到危险，全队马上回到上一个存档点，没有次数限制。每关 3 颗 ⭐：过关、限时、拿到 🥭；没有人掉下去就有 👑。卡住会有提示，也可以按右上角 ⋯ 重来 / 跳过 / 选关。一个人玩会加 2 个电脑队友。电脑键盘：A D 走，W / 空格跳，J 吞 / 吐（按住 J 用 W S 调方向）。',
    defaults: { lv: 0 }, // 0 = 从上次打到的那关继续
    settings(V) { const o = gopt(V, 'bond'), at = bndNextAt(), lv = +o.lv ? clamp(+o.lv, 1, BND_BUILT) - 1 : at, l = BND_L2[lv], b = bndProg().best[lv]; return `<label>从哪一关开始</label><div class="bnd-pick" style="--c:${BND_CH[Math.floor(lv / 8)].c}"><small>${lv === at ? '▶ 接着上次' : '你选了'}</small><b>第 ${lv + 1} 关 · ${esc(l.n)}</b><p>${esc(l.goal)}</p>${b && b[1] ? `<i>最快 ${bndFmt(b[1])} · ${b[2] ? `掉下去 ${b[2]} 次` : '没人掉下去'}</i>` : ''}</div>${bndMap(lv, i => `data-opt="bond:lv:${i + 1}"`)}<p class="hint">进度存在每个人的手机。没打过的也可以直接选。</p>`; },
    start(st, ids) {
      ids = ids.slice(0, 8); const o = gopt(st, 'bond'); let k = st.players.filter(p => p.bot).length;
      const bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); return id; };
      if (ids.filter(id => !isBot(id)).length <= 1 && !o.min2) while (ids.length < 3) ids.push(bot()); // 一个人玩：加电脑队友，凑 3 个
      while (ids.length < 2) ids.push(bot());
      const w = bndWant && Date.now() - bndWant.at < 20000 ? bndWant.lv : +o.lv ? +o.lv - 1 : bndNextAt(), lv = clamp(w, 0, BND_BUILT - 1); if (st.opts && st.opts.bond) st.opts.bond.lv = 0; // 选过一次就回到「接着上次」
      return { v: 2, r: 3, l0: lv, pg: bndProg().best, ids, n: ids.length, seed: Math.floor(Math.random() * 1e9), lv, ph: 'play', cp: 0, rs: 0, rn: 0, lf: 0, on: {}, key: null, falls: {}, eat: {}, ate: {}, res: [], vote: {}, t0: Date.now() };
    },
    view: st => st.g, stop: bndStop,
    onMsg(m) {
      const G = bndG(); if (!bnd || !G || !bnd.L) return;
      if (m.t === 'bndm' || m.t === 'bndb') {
        if (m.lk !== bnd.lvKey || (m.w && !bnd.rj && bnd.t > 3)) return;
        if (m.id === S.hostId && m.id !== me.id && m.e != null) { const d = m.e - bnd.t; bnd.t += Math.abs(d) > 1 ? d : d * 0.1; if (m.c && bnd.L.crates) m.c.forEach((v, j) => { const C = bnd.L.crates[j], q = C && v - C.x; if (C && !bndOn(G)[C.ch]) C.x += Math.abs(q) > 60 ? q : q * 0.25; }); if (m.u && bnd.L.pulls) m.u.forEach((v, j) => { const U = bnd.L.pulls[j]; if (U && U.p < 1) U.p += (v - U.p) * 0.3; }); if (m.o && bnd.L.plates) bnd.L.plates.forEach((p, j) => { if (p.no && p.dn) { if (m.o[j] === '1') p.ok = 1; else if (p.ok && bnd.t - p.dt > 1.8) p.ok = 0; } }); } // 号码踩对没有：听房主的，不然每部手机看到的先后不一样，门永远不开。 时间跟房主对（船的位置才会一样）
        if (m.g && bnd.L.eggs && bnd.L.eggs.length && m.g.id) bndEggSet(m.g);
        if (m.t === 'bndm' && G.r && (!m.r || (G.lv >= 48 && m.r < 3)) && m.lk === bnd.lvKey && m.id !== me.id && fx.once('bndold:' + m.id + bndKey(G))) fx.toast(pname(m.id) + ' 的手机还是旧版，地图不一样。请他关掉网页再打开'); // 0.145 的手机没有带 r
        if (m.t === 'bndm') bndNetBody(G, m.id, m.p, false, m.k); else for (const id in m.b) bndNetBody(G, id, m.b[id], true, m.id === S.hostId);
        return;
      }
      if (m.t === 'bndw') { bndTell(G, m); return; } if (m.t === 'bndr') { bndTold(G, m); return; }
      if (m.t === 'bndx') { const o = bnd.b[m.id]; if (o && bndMine(m.id)) bndGoIn(G, o, m.by); return; }
      if (m.t === 'bnds') { if (bndMine(m.id)) bndFly(G, m); const hd = bnd.b[m.by]; if (hd && !bndMine(m.by)) { hd.mouth = 1; bndFx('spit', hd.x, hd.y, m.a); sfx.whoosh(); } return; }
      if (m.t === 'bnde') { if (m.lk !== bnd.lvKey || !m.e) return; bndApply(m.e); if (role === 'host') bndCommit(m.e); return; }
      if (m.t === 'bndp') { if (role === 'host') bndMerge(m.b, null); return; }
      if (m.t === 'bndq') { if (m.id !== me.id) bndSay(m.id, String(m.s || '').slice(0, 12)); }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), host = role === 'host', LV = bndLvs(g), lv = LV[g.lv] || LV[0], res = g.res || [], last = g.lv >= LV.length - 1;
      let card = '';
      if (g.v) card = g.ph === 'clear' || g.ph === 'over' ? bndCards(g, host) : '';
      else if (g.ph === 'clear') { const r = res[g.lv] || { s: 1, t: 0 }; card = `<div class="bnd-card" id="bndClear"><h3>🎉 第 ${g.lv + 1} 关过了！</h3><div class="bnd-st">${'⭐'.repeat(r.s)}${'☆'.repeat(3 - r.s)}</div><p>用时 ${bndFmt(r.t)}${r.f ? ` · 掉下去 ${r.f} 次` : ' · 没人掉下去'}</p><p>${last ? '全部通关！' : `下一关：${esc(BND_LV[g.lv + 1].n)}`}</p>${host ? `<button class="btn gold big" id="bndNext">${last ? '看成绩 🏆' : '下一关 ▶'}</button>` : '<p>马上自动下一关…</p>'}</div>`; }
      if (g.ph === 'over' && !g.v) {
        const stars = res.reduce((s, r) => s + (r ? r.s : 0), 0), tt = res.reduce((s, r) => s + (r ? r.t : 0), 0), done = res.filter(r => r && !r.skip).length;
        const topOf = o => { const e = Object.entries(o || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0]; return e ? `${esc(pname(e[0]))}（${e[1]} 次）` : '没有人'; };
        card = `<div class="bnd-card" id="bndOver"><h3>🪢 ${done >= BND_LV.length ? '全部通关！' : `过了 ${done} 关`}</h3><div class="bnd-st">⭐ ${stars}<small style="font-size:14px;letter-spacing:0"> / ${BND_LV.length * 3}</small></div><p>总时间 ${bndFmt(tt)} · ${g.ids.length} 个人绑在一起</p>
          ${BND_LV.map((l, j) => { const r = res[j]; return r ? `<div class="bnd-row"><span>第 ${j + 1} 关 ${esc(l.n)}</span><b>${r.skip ? '跳过' : '⭐'.repeat(r.s) + ' ' + bndFmt(r.t)}</b></div>` : ''; }).join('')}
          <div class="bnd-aw"><span>🫃 被吞最多：<b>${topOf(g.eat)}</b></span><span>😋 最爱吞人：<b>${topOf(g.ate)}</b></span><span>🕳️ 掉下去最多：<b>${topOf(g.falls)}</b></span></div>
          ${host ? '<button class="btn gold big" id="bndAgain">再玩一次</button><button class="btn" id="bndLobby">回大厅</button>' : '<p>等房主</p>'}</div>`;
      }
      const pad = inG && g.ph === 'play' ? `<div id="bndShout">${BND.SHOUT.map((s, j) => `<button data-bndsay="${j}">${s}</button>`).join('')}</div><div class="bnd-pad"><div id="bndMove"><b>◀</b><b>▶</b></div><div class="bnd-btns"><button class="bnd-b" id="bndEat"><span>😋</span><small>吞</small></button><button class="bnd-b" id="bndJump"><span>⬆</span><small>跳 · 按住爬</small></button></div></div>` : '';
      return {
        html: `<div class="cv" id="bndCv"><div class="bnd-hud"><div class="bnd-hl"><div id="bndLv">第 ${g.lv + 1}/${LV.length} 关 · ${esc(lv.n)}</div><div id="bndGoal">${g.ph === 'over' ? '' : inG ? lv.goal : g.ids.length < 8 ? '👀 先看他们玩，下一关你就一起绑上' : '👀 人满了（最多 8 个），先看他们玩'}</div></div><div class="bnd-hr"><span id="bndTime">⏱ 0:00</span><span id="bndExit">🚪 0/${g.ids.length}</span>${g.ph === 'play' && inG ? '<button id="bndMenuB" aria-label="重来或跳过">⋯</button>' : ''}</div></div><div id="bndBelly"></div><div id="bndMsg"></div>${pad}${card}</div>`,
        bind() {
          const s = bndSetup(V), cv = $('#bndCv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild); if (s.sel) { if (g.ph === 'play') bndSelOpen(); else s.sel = 0; } // 重画的时候，选关那页不要自己关掉
          on('bndNext', bndNextLv); on('bndAgain', () => (g.v ? bndNextCh(g.lv % 8 === 7 && (g.res || [])[g.lv] ? (g.lv + 1) % bndCnt(g) : g.lv) : lobby.start())); on('bndSame', () => bndWarp(g.lv)); { const q = $('#bndBelly'); if (q) q.onclick = e => { if (e.target.closest('[data-bndskip]')) bndVote('skip'); }; } on('bndLobby', lobby.toLobby); on('bndMenuB', bndPop);
          document.querySelectorAll('[data-bndsay]').forEach(b => (b.onclick = () => bndShout(BND.SHOUT[+b.dataset.bndsay])));
          const mvE = $('#bndMove');
          if (mvE) { const mv = e => { const r = mvE.getBoundingClientRect(), d = e.clientX < r.left + r.width / 2 ? -1 : 1; s.tmv = d; const bs = mvE.querySelectorAll('b'); bs[0].classList.toggle('on', d < 0); bs[1].classList.toggle('on', d > 0); bndMvSync(); };
            mvE.onpointerdown = e => { e.preventDefault(); try { mvE.setPointerCapture(e.pointerId); } catch {} s.mvPid = e.pointerId; mv(e); }; mvE.onpointermove = e => { if (s.mvPid === e.pointerId) mv(e); }; }
          const jb = $('#bndJump'); if (jb) jb.onpointerdown = e => { e.preventDefault(); try { jb.setPointerCapture(e.pointerId); } catch {} s.tj = e.pointerId; s.jq = 1; jb.classList.add('on'); bndMvSync(); };
          const eb = $('#bndEat');
          if (eb) { eb.onpointerdown = e => { e.preventDefault(); try { eb.setPointerCapture(e.pointerId); } catch {} eb.classList.add('on'); setTimeout(() => eb.classList.remove('on'), 150); bndEatDown('ptr', e.pointerId, e.clientX, e.clientY); };
            eb.onpointermove = e => { const A = s.aim; if (!A || A.src !== 'ptr' || A.pid !== e.pointerId) return; const dx = e.clientX - A.x0, dy = e.clientY - A.y0, len = Math.hypot(dx, dy); if (len > 14) { A.a = Math.atan2(dy, dx); A.p = clamp(0.55 + (len - 14) / 80 * 0.45, 0.55, 1); } }; }
          if (g.ph === 'clear' && fx.once('bndClr:' + bndKey(g))) { sfx.big(); fx.confetti(); }
          if (g.ph === 'over' && fx.once('bndOver:' + g.seed)) { sfx.big(); fx.confetti(); }
        },
      };
    },
  };
