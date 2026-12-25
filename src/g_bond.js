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
#bndBelly{position:absolute;z-index:3;left:8px;right:8px;top:var(--bndTop,74px);display:flex;gap:5px;flex-wrap:wrap;pointer-events:none}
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
#bndPop{position:absolute;z-index:5;right:8px;top:44px;display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:14px;background:rgba(12,20,38,.94);box-shadow:0 6px 18px rgba(0,0,0,.5)}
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
  function bndBuild(lv, n) {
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
  function bndSave(fn) { // 一个人玩：直接改自己手机的状态（不碰服务器）；有别人：照常 save
    if (!bndLocal()) return save(fn);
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
    const b = bnd.b[id]; return !online.has(id) && (!b || performance.now() - b.seen > 4000); // 掉线的人：房主先帮他走（电脑代打）
  }
  function bndStop() { if (!bnd) return; cancelAnimationFrame(bnd.raf); window.removeEventListener('keydown', bnd.kd); window.removeEventListener('keyup', bnd.ku); window.removeEventListener('pointerup', bnd.pu); window.removeEventListener('pointercancel', bnd.pu); bnd = null; }
  function bndSpot(G, L, i) { const cp = G.cp || 0, s = cp > 0 && L.segs[cp - 1] ? L.segs[cp - 1] : null; return { x: (s ? s.ax : L.spawn.x) + i * 12, y: (s ? s.ay : L.spawn.y) - 18 }; }
  function bndLoad(G) { // 新的一关（或这关重来）：大家回起点
    const L = (bnd.L = bndBuild(G.lv, G.n || G.ids.length)); bnd.lvKey = bndKey(G); bnd.t = 0; bnd.acc = 0; bnd.onL = {}; bnd.keyL = null; bnd.rs = G.rs || 0; bnd.rsT = -9; bnd.segT = {}; bnd.done = 0; bnd.fx = []; bnd.say = {}; bnd.ask = {}; bnd.aim = null; bnd.eatQ = 0; bnd.jq = 0;
    bnd.gag = 0; bnd.fell = {}; bnd.stat = { eat: {}, ate: {} }; bnd.prevIn = {}; bnd.cam = null; bnd.msg = null; bnd.cpSent = -1; bnd.clearSent = 0; bnd.b = {};
    G.ids.forEach((id, i) => { const p = bndSpot(G, L, i); bnd.b[id] = bndBody(id, p.x, p.y); });
    bndIndex(G);
  }
  function bndRespawn(G) { // 有人掉下去：全队回存档点（每部手机搬自己算的那几个）
    bnd.rs = G.rs || 0; const L = bnd.L;
    G.ids.forEach((id, i) => { const b = bnd.b[id]; if (!b) return; b.in = null; b.dead = 0; if (!bndMine(id)) return; const p = bndSpot(G, L, i); Object.assign(b, { x: p.x, y: p.y, px: p.x, py: p.y, vx: 0, vy: 0, g: false, on: null, onM: -1, fly: 0, reel: null, q: bnd.rs, ais: {} }); });
    bnd.msg = { h: '掉下去了！<small>全队回到存档点</small>', until: performance.now() + 1600 }; sfx.die(); bnd.aim = null;
  }
  function bndIndex(G) { // 谁在谁肚子里 → 每个人的「最外面那个身体」、一个身体里有几个人
    const root = {}, mem = {}, mass = {};
    for (const id of G.ids) { let b = bnd.b[id], k = 0; while (b && b.in && bnd.b[b.in] && k++ < 9) b = bnd.b[b.in]; const r = b ? b.id : id; root[id] = r; (mem[r] = mem[r] || []).push(id); }
    for (const r in mem) mass[r] = mem[r].length;
    bnd.root = root; bnd.mem = mem; bnd.mass = mass;
    const L = bnd.L, segs = L.segs; let d = 0;
    while (d < segs.length - 1 && G.ids.every(id => { const o = bnd.b[root[id]]; return o && o.x > segs[d].x1; })) d++;
    bnd.done = d; if (bnd.segT[d] == null) bnd.segT[d] = bnd.t;
    bnd.hum = G.ids.some(id => !bndIsAI(id)); // 有没有真人在玩（有的话电脑先等一下，让人先试）
  }
  function bndLinks(b) { // 绳子直接连着 b 的其他身体
    const G = bnd.G, out = [];
    for (const id of bnd.mem[b.id] || [b.id]) { const i = G.ids.indexOf(id); for (const j of [i - 1, i + 1]) { const nid = G.ids[j]; if (!nid) continue; const r = bnd.b[bnd.root[nid]]; if (r && r !== b && !r.dead && !out.includes(r)) out.push(r); } }
    return out;
  }
  const bndSolid = (x, y) => { for (const s of bnd.sol) if (x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return true; return false; };
  function bndMoverX(M, t) { const tt = (M.x1 - M.x0) / M.spd, cyc = 2 * (M.pause + tt), p = ((t % cyc) + cyc) % cyc; if (p < M.pause) return M.x0; if (p < M.pause + tt) return M.x0 + (p - M.pause) * M.spd; if (p < 2 * M.pause + tt) return M.x1; return M.x1 - (p - 2 * M.pause - tt) * M.spd; }
  function bndMoverLeft(M, t) { const tt = (M.x1 - M.x0) / M.spd, cyc = 2 * (M.pause + tt), p = ((t % cyc) + cyc) % cyc; return p < M.pause ? M.pause - p : 0; } // 靠在左边还有几秒
  function bndFx(k, x, y, a) { if (bnd.fx.length < 60) bnd.fx.push({ k, x, y, a: a || 0, t: 0 }); }
  function bndSay(id, s, net) { bnd.say[id] = { s, until: performance.now() + 1700 }; if (s === BND.SHOUT[2]) bnd.ask[id] = bnd.t; if (net) bndNow({ t: 'bndq', id, s }); }

  // ───── 一步物理（1/60 秒）─────
  function bndMoveX(b, dx) {
    b.x += dx;
    for (const s of bnd.sol) if (b.x + b.hw > s.x && b.x - b.hw < s.x + s.w && b.y + b.hh > s.y + 0.01 && b.y - b.hh < s.y + s.h) {
      if (b.y + b.hh - s.y <= 8 && b.vy >= 0 && dx !== 0) { b.y = s.y - b.hh; continue; } // 脚差一点点：让他踩上去
      const pl = b.x + b.hw - s.x, pr = s.x + s.w - (b.x - b.hw); // 往比较浅的那边推出去（照走的方向推的话，变胖卡进墙再往回走会穿到墙的另一边）
      if (pl < pr || (pl === pr && dx > 0)) { b.x = s.x - b.hw; b.wall = 1; } else { b.x = s.x + s.w + b.hw; b.wall = -1; }
      if (!(b.fly > 0)) b.vx = 0;
    }
  }
  function bndMoveY(b, dy) {
    b.y += dy; let g = false, onM = -1;
    for (const s of bnd.sol) if (b.x + b.hw > s.x + 0.01 && b.x - b.hw < s.x + s.w - 0.01 && b.y + b.hh > s.y && b.y - b.hh < s.y + s.h) {
      if (dy >= 0 && b.py + b.hh <= s.y + Math.max(8, dy + 2)) { b.y = s.y - b.hh; if (b.vy > 0) { if (b.vy > 520) b.sq = 1; b.vy = 0; } g = true; if (s.mi != null) onM = s.mi; }
      else if (dy < 0 && b.py - b.hh >= s.y + s.h - Math.max(8, 2 - dy)) { b.y = s.y + s.h + b.hh; if (b.vy < 0) b.vy = 0; }
    }
    b.g = g; b.onM = onM; if (g) b.fly = 0;
  }
  function bndPhys(G, b, h) {
    const L = bnd.L, c = b.ctl, m = bnd.mass[b.id] || 1, fat = m > 1, mf = fat ? 0.8 : 1;
    const hw = fat ? 19 : 15, hh = fat ? 22 : 18; if (b.hh !== hh) { b.y -= hh - b.hh; b.hw = hw; b.hh = hh; }
    b.px = b.x; b.py = b.y; b.cd = Math.max(0, b.cd - h); b.fly = Math.max(0, b.fly - h); b.sq = Math.max(0, b.sq - h * 4); b.mouth = Math.max(0, b.mouth - h * 3); b.wallP = b.wall; b.wall = 0; b.inp = c.mx ? 1 : 0;
    if (c.mx) { b.face = c.mx > 0 ? 1 : -1; b.walk += h * 12; }
    if (b.onM >= 0 && L.movers[b.onM]) b.x += L.movers[b.onM].dx; // 站在船上：跟着走
    if (b.on) { const o = bnd.b[b.on]; if (o && !o.in && !o.dead && o.on !== b.id && Math.abs(b.x - o.x) < b.hw + o.hw - 4 && Math.abs(b.y + b.hh - (o.y - o.hh)) < 18) { b.x += o.x - b.onX; b.onX = o.x; b.y = o.y - o.hh - b.hh; b.py = b.y; b.vy = 0; b.g = true; } else b.on = null; } // 站在别人头上：跟着走
    const links = bndLinks(b), headed = G.ids.some(id => { const o = bnd.b[id]; return o && o.on === b.id && !o.in && !o.dead; });
    // 按住跳 = 沿着绳子爬向站稳的邻居（他在我上面，或者我在空中）
    b.jhT = c.jh ? b.jhT + h : 0; let reel = null;
    if (c.jh && b.jhT > 0.2 && !(b.fly > 0)) {
      let best = null;
      for (const o of links) { if (!o.g) continue; const d = Math.hypot(o.x - b.x, o.y - b.y); if (d > BND.MAX + 60 || d < 46 || !(o.y < b.y - 30 || (!b.g && o.y < b.y + 24))) continue; const sc = o.y - (Math.sign(o.x - b.x) === b.face ? 20 : 0); if (!best || sc < best.sc) best = { o, sc }; }
      if (best) reel = best.o;
    }
    if (reel) { const dx = reel.x - b.x, dy = reel.y - 6 - b.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d * BND.REEL; b.vy = dy / d * BND.REEL; if (b.wallP && Math.sign(dx) === b.wallP) b.vy = -BND.REEL; b.g = false; b.on = null; b.onM = -1; b.reel = reel.id; if (Math.abs(dx) > 4) b.face = dx > 0 ? 1 : -1; }
    else {
      if (b.reel) { b.reel = null; if (b.vy > -240) b.vy = -240; }
      const tv = c.mx * BND.SPD * mf;
      if (b.g) { const a = 2600 * h; b.vx += clamp(tv - b.vx, -a, a); }
      else if (c.mx) { if (!(Math.abs(b.vx) > BND.SPD && Math.sign(tv) === Math.sign(b.vx))) { const a = (b.fly > 0 ? 500 : 1200) * h; b.vx += clamp(tv - b.vx, -a, a); } }
      else if (Math.abs(b.vx) <= BND.SPD && !(b.fly > 0)) b.vx *= Math.max(0, 1 - 2.5 * h);
      b.coy = b.g ? 0.1 : Math.max(0, b.coy - h);
      if (c.jp && b.coy > 0) {
        if (headed) { if (b.id === me.id && !bnd.auto) bndSay(b.id, '头上有人！'); }
        else { b.vy = -BND.JUMP * (fat ? 0.82 : 1); b.g = false; b.coy = 0; b.on = null; b.onM = -1; b.sq = 1; if (b.id === me.id) sfx.pop(); }
      }
      b.vy = Math.min(1300, b.vy + BND.G * h);
    }
    c.jp = 0;
    // 绳子：240 以内是松的；240–300 有弹力；300 到底
    let pull = 0;
    if (!reel) for (const o of links) {
      const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1, s = d - BND.ROPE; if (s <= 0) continue;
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
    bndMoveX(b, (b.vx + pull + wind) * h); bndMoveY(b, b.vy * h);
    for (const o of links) { // 绳子到底
      const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1; if (d <= BND.MAX) continue;
      const ux = dx / d, uy = dy / d, ex = d - BND.MAX;
      if (!b.g) { const k = o.g ? 1 : 0.5; bndMoveX(b, ux * ex * k); const py = b.py; b.py = b.y; bndMoveY(b, uy * ex * k); b.py = py; const vr = b.vx * ux + b.vy * uy; if (vr < 0) { b.vx -= ux * vr * k; b.vy -= uy * vr * k; } }
      else if (o.g ? c.mx * ux < 0 || ex > 40 : c.mx * ux < 0) bndMoveX(b, ux * ex * (c.mx * ux < 0 ? 1 : 0.5)); // 他吊着：我走不远，要等他爬上来
    }
    if (!b.g && b.vy >= 0 && !reel && !(b.fly > 0.9)) for (const id of G.ids) { // 掉在别人头上
      const o = bnd.b[id]; if (!o || o === b || o.in || o.dead || o.on === b.id) continue; const top = o.y - o.hh;
      if (Math.abs(b.x - o.x) < b.hw + o.hw - 6 && b.y + b.hh >= top && b.py + b.hh <= top + 10 + Math.max(0, o.py - o.y)) { if (b.vy > 300) b.sq = 1; b.y = top - b.hh; b.vy = 0; b.g = true; b.on = o.id; b.onX = o.x; b.fly = 0; break; }
    }
    // 碰到东西
    const on = bndOn(G), kh = bndKeyId(G);
    if (L.key && !kh && Math.abs(b.x - L.key.x) < 36 && Math.abs(b.y - L.key.y) < 42) bndEvent({ k: 'key', id: b.id });
    for (const d of L.doors) if (d.lock && !on[d.ch] && kh && bnd.root[kh] === b.id && b.x + b.hw > d.x - 8 && b.x < d.x + 40 && b.y > d.y) bndEvent({ k: 'on', ch: d.ch });
    if (fat && b.g) for (const p of L.plates) if (p.heavy && !on[p.ch] && Math.abs(b.x - p.x) < p.w / 2 + b.hw - 4 && Math.abs(b.y + b.hh - p.y) < 8) bndEvent({ k: 'on', ch: p.ch });
    if (b.y > L.kill) { b.dead = 1; b.fellAt = performance.now(); bndEvent({ k: 'fall', id: b.id, q: bnd.rs }); }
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
    o.in = by; o.on = null; o.onM = -1; o.vx = o.vy = 0; o.g = false; o.reel = null; o.esc = 0; o.fly = 0; o.x = hd.x; o.y = hd.y; hd.mouth = 1; bndFx('gulp', hd.x, hd.y); sfx.eat(); if (o.id === me.id) fx.vib(40);
    bndIndex(G); bndSendBody(o); return true;
  }
  function bndSpit(G, b, ang, pw) { // ang 弧度（0 = 右、负的 = 往上），pw 0.4–1
    const kid = bndKid(G, b.id); if (!kid || b.cd > 0 || b.in || b.dead) return false;
    b.cd = 0.45; b.mouth = 1; b.face = Math.cos(ang) >= 0 ? 1 : -1; bndFx('spit', b.x, b.y, ang); sfx.whoosh(); if (b.id === me.id) fx.vib(25);
    const m = { t: 'bnds', by: b.id, id: kid, a: +ang.toFixed(3), p: +clamp(pw, 0.4, 1).toFixed(2), x: Math.round(b.x), y: Math.round(b.y - 4) };
    if (bndMine(kid)) bndFly(G, m); else bndNow(m);
    return true;
  }
  function bndFly(G, m) { const o = bnd.b[m.id]; if (!o || o.in !== m.by) return; const v = BND.SPIT * clamp(+m.p || 0.6, 0.4, 1); Object.assign(o, { in: null, x: m.x, y: m.y, px: m.x, py: m.y, vx: Math.cos(m.a) * v, vy: Math.sin(m.a) * v, fly: 1.2, g: false, on: null, onM: -1, cd: 0.3, reel: null }); bndIndex(G); bndSendBody(o); }
  const bndAim = aim => { const vy = Math.sqrt(2 * BND.G * aim.up), t = vy / BND.G, vx = aim.dx / t; return { a: Math.atan2(-vy, vx), p: clamp(Math.hypot(vx, vy) / BND.SPIT, 0.4, 1) }; }; // 最高点在 (dx, up) 的抛物线

  // ───── 一次性的事：红板 / 大门 / 钥匙 / 掉下去（自己先算，房主存进 st.g）─────
  function bndEvent(e) { bndApply(e); if (bnd.local || role === 'host') bndCommit(e); else bndNow({ t: 'bnde', e, lk: bnd.lvKey }); }
  function bndApply(e) { if (e.k === 'on' && !bnd.onL[e.ch]) { bnd.onL[e.ch] = 1; sfx.rope(); } if (e.k === 'key' && !bnd.keyL) { bnd.keyL = e.id; sfx.ok(); } }
  function bndCommit(e) {
    const lk = bnd.lvKey; let bump = false;
    if (e.k === 'fall') { const fk = e.id + ':' + e.q; if (bnd.fell[fk] || e.q !== bnd.rs) return; bnd.fell[fk] = 1; bump = bnd.t - bnd.rsT > 0.8; if (bump) bnd.rsT = bnd.t; }
    bndSave(st => { const g = st.g; if (!g || bndKey(g) !== lk || g.ph !== 'play') return false;
      if (e.k === 'on') { if ((g.on || {})[e.ch]) return false; g.on = g.on || {}; g.on[e.ch] = 1; }
      else if (e.k === 'key') { if (g.key) return false; g.key = e.id; }
      else if (e.k === 'fall') { g.falls = g.falls || {}; g.falls[e.id] = (g.falls[e.id] || 0) + 1; g.lf = (g.lf || 0) + 1; if (bump) g.rs = (g.rs || 0) + 1; }
      else return false; });
  }

  // ───── 网络：送自己算的身体、收别人的 ─────
  const bndPack = o => { const M = o.onM >= 0 && bnd.L.movers[o.onM]; return [Math.round(o.x), Math.round(o.y), Math.round(o.vx), Math.round(o.vy), (o.g ? 1 : 0) | (o.face > 0 ? 2 : 0) | (o.inp ? 4 : 0) | (o.ai ? 8 : 0) | (o.dead ? 16 : 0) | (o.fly > 0 ? 32 : 0) | (o.wig ? 64 : 0) | (o.reel ? 128 : 0) | (o.mouth > 0.5 ? 256 : 0), o.in || 0, o.on || 0, o.on && bnd.b[o.on] ? Math.round(o.x - bnd.b[o.on].x) : 0, M ? o.onM + 1 : 0, M ? Math.round(o.x - M.x) : 0, o.q || 0]; };
  function bndSendBody(o) { if (!bnd || bnd.local || !bndMine(o.id)) return; if (o.id === me.id) bndNow({ t: 'bndm', id: me.id, lk: bnd.lvKey, e: +bnd.t.toFixed(2), p: bndPack(o) }); else bndNow({ t: 'bndb', id: me.id, lk: bnd.lvKey, e: +bnd.t.toFixed(2), b: { [o.id]: bndPack(o) } }); }
  function bndSendAll(G) {
    if (bnd.local) return; const mineB = bnd.b[me.id];
    if (mineB && G.ids.includes(me.id)) bcast({ t: 'bndm', id: me.id, lk: bnd.lvKey, e: +bnd.t.toFixed(2), p: bndPack(mineB) });
    if (role === 'host') { const pk = {}; let n = 0; for (const id of G.ids) if (id !== me.id && bndMine(id) && bnd.b[id]) { bnd.b[id].ai = 1; pk[id] = bndPack(bnd.b[id]); n++; } if (n) bcast({ t: 'bndb', id: me.id, lk: bnd.lvKey, e: +bnd.t.toFixed(2), b: pk }); }
  }
  function bndNetBody(G, id, p, fromHost) {
    const o = bnd.b[id]; if (!o || id === me.id) return; if (!fromHost) o.seen = performance.now(); else if (bndMine(id)) return; // 房主送的是他帮算的；他本人回来了会自己送
    o.seenAny = performance.now();
    const f = p[4], wasIn = o.in, M = p[8] ? bnd.L.movers[p[8] - 1] : null;
    o.tx = M ? M.x + p[9] : p[0]; o.ty = p[1]; o.tvx = p[2]; o.tvy = p[3]; o.mRel = M ? { i: p[8] - 1, x: p[9] } : null;
    o.g = !!(f & 1); o.face = f & 2 ? 1 : -1; o.inp = f & 4 ? 1 : 0; o.ai = f & 8 ? 1 : 0; o.dead = f & 16 ? 1 : 0; o.fly = f & 32 ? 0.3 : 0; o.wig = f & 64 ? 1 : 0; o.reel = f & 128 ? 1 : null; if (f & 256) o.mouth = 1;
    o.in = p[5] || null; o.on = p[6] || null; o.ox = p[7]; o.at = performance.now();
    if (o.in !== wasIn) { if (o.in) { const hd = bnd.b[o.in]; if (hd) { hd.mouth = 1; bndFx('gulp', hd.x, hd.y); sfx.eat(); } } bndIndex(G); }
    if ((wasIn && !o.in) || p[10] !== o.q || Math.hypot(o.tx - o.x, o.ty - o.y) > 240) { o.x = o.px = o.tx; o.y = o.py = o.ty; }
    o.q = p[10];
  }
  function bndSmooth(G, dt, now) { // 别人的身体：往最新位置滑过去
    const k = 1 - Math.exp(-dt * 14);
    for (const id of G.ids) { const o = bnd.b[id]; if (!o || bndMine(id)) continue;
      o.px = o.x; o.py = o.y; o.sq = Math.max(0, o.sq - dt * 4); o.mouth = Math.max(0, o.mouth - dt * 3); if (o.inp) o.walk += dt * 12;
      const fat = (bnd.mass[id] || 1) > 1; o.hw = fat ? 19 : 15; o.hh = fat ? 22 : 18;
      if (o.in) { const hd = bnd.b[bnd.root[id]]; if (hd && hd !== o) { o.x = hd.x; o.y = hd.y; } continue; }
      const ob = o.on && bnd.b[o.on]; if (ob && !ob.in && o.g) { o.x += (ob.x + o.ox - o.x) * Math.min(1, k * 1.5); o.y = ob.y - ob.hh - o.hh; continue; }
      const age = Math.min(0.2, (now - (o.at || now)) / 1000), M = o.mRel && bnd.L.movers[o.mRel.i];
      const tx = M ? M.x + o.mRel.x : o.tx + o.tvx * age, ty = o.g ? o.ty : o.ty + o.tvy * age;
      o.x += (tx - o.x) * k; o.y += (ty - o.y) * k;
    }
  }

  // ───── 电脑队友（也用在：掉线的人、测试的自动玩）─────
  function bndJumpAI(b) { const A = b.ais; if (b.g && !(A.jcd > 0)) { b.ctl.jp = 1; A.jcd = 0.25; } }
  function bndGo(b, tx, tol, fat) { // 走去 tx：矮墙 / 小坑自己跳，太高 / 太宽就停。到了回 true
    const c = b.ctl, dx = tx - b.x; if (Math.abs(dx) <= (tol || 5)) { c.mx = 0; return true; }
    const d = dx > 0 ? 1 : -1; c.mx = d; if (!b.g) return false;
    const car = b.on && bnd.b[b.on], feet = car ? car.y + car.hh : b.y + b.hh, ax = b.x + d * (b.hw + 6);
    if (bndSolid(ax, feet - 5)) { let hgt = 0; while (hgt < 140 && bndSolid(ax, feet - 5 - hgt)) hgt += 6; if (hgt <= (fat ? 50 : 82)) bndJumpAI(b); else c.mx = 0; return false; }
    if (!bndSolid(b.x + d * 12, feet + 5)) { // 前面没地
      for (let q = 24; q <= (fat ? 90 : 150); q += 8) { const px = b.x + d * q; if ((bndSolid(px, feet + 5) || bndSolid(px, feet + 44)) && !bndSolid(px, feet - 74)) { if (Math.abs(dx) > q - 12) bndJumpAI(b); return false; } }
      if (!(bndSolid(b.x + d * 26, feet + 100) || bndSolid(b.x + d * 26, feet + 220))) c.mx = 0; // 下面是空的：停在边上
    }
    return false;
  }
  function bndAI(G, b, h) {
    const L = bnd.L, segs = L.segs, c = b.ctl, A = b.ais, n = G.ids.length, i = G.ids.indexOf(b.id);
    c.mx = 0; c.jh = 0; A.jcd = Math.max(0, (A.jcd || 0) - h); A.ecd = Math.max(0, (A.ecd || 0) - h); A.air = b.g ? 0 : (A.air || 0) + h; A.still = b.g && Math.abs(b.vx) < 5 ? (A.still || 0) + h : 0;
    if (b.fly > 0) return; // 被吐出去、还在飞：不乱动
    const segOf = o => { let j = 0; while (j < segs.length - 1 && o.x > segs[j].x1) j++; return j; };
    const k = segOf(b), sg = segs[k], kd = bnd.done, kid = bndKid(G, b.id), fat = !!kid;
    const roots = G.ids.filter(id => bnd.root[id] === id && bnd.b[id] && !bnd.b[id].dead).map(id => bnd.b[id]), aiRoots = roots.filter(o => bndIsAI(o.id));
    const lead = bnd.t - (bnd.segT[kd] == null ? bnd.t : bnd.segT[kd]) > (bnd.hum ? BND.LEAD : 0.5); // 有真人：电脑先等几秒，让人先试
    const go = (tx, tol) => bndGo(b, tx, tol, fat), after = j => segs[j].ax + 10 + i * 10;
    const spitDef = () => { if (b.cd <= 0 && A.still > 0.15) bndSpit(G, b, b.face > 0 ? -1.05 : -2.09, 0.55); };
    // 第 1 关开场：两个电脑先表演一次「吞了再吐」
    if (L.gag && !bnd.gag && isBot(b.id)) {
      const bots = roots.filter(o => isBot(o.id) || (kid && o === b));
      if (bnd.t > 9 || bots.length < 2) bnd.gag = 1;
      else if (bnd.t > 1.2) { const T = bots[0], V = bots[1];
        if (b === T) { if (kid) { if (b.cd <= 0) { bndSay(b.id, '呸！', 1); bndSpit(G, b, -1.3, 0.7); bnd.gag = 1; } } else if (Math.hypot(V.x - b.x, V.y - b.y) < BND.EAT - 8) { if (A.ecd <= 0) { bndEat(G, b, V.id); A.ecd = 0.6; } } else go(V.x, 20); return; }
        if (b === V) return; }
    }
    // 我先过了、别人还没过：站好等（过了门的要帮后面踩板）
    if (k > kd) {
      const gs = segs[kd];
      if (gs.k === 'plate' && roots.some(o => o.x < gs.dx + 26)) { const h2 = aiRoots.find(o => o.x > gs.dx + 26), held = roots.some(o => o !== b && o.g && Math.abs(o.x - gs.p2) < 24); if (h2 === b && !held) { go(gs.p2, 4); return; } }
      if (go(after(k - 1), 6) && kid) spitDef(); return;
    }
    // 绳子直接连着的人已经过去、站稳了：按住跳爬过去
    const anc = (sg.k === 'stack' || sg.k === 'toss' || sg.k === 'wind') && bndLinks(b).find(o => o.g && o.x > sg.x1 + 8);
    if (anc) { const d = Math.hypot(anc.x - b.x, anc.y - b.y); if (b.g && d > BND.MAX + 20 && Math.abs(b.x - sg.rx) > 14) { go(sg.rx, 6); return; } c.jh = 1; c.mx = anc.x > b.x ? 1 : -1; if (b.g && !(anc.y < b.y - 30)) bndJumpAI(b); return; }
    if (!b.g && A.air > 0.8) { const o = bndLinks(b).find(o => o.g && o.y < b.y + 24); if (o) { c.jh = 1; c.mx = o.x > b.x ? 1 : -1; return; } } // 吊在半空：爬回去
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
    if (sg.k === 'stack') {
      const fl = sg.ay + 112, base = roots.find(o => o.g && !o.on && Math.abs(o.x - sg.bx) < 14 && Math.abs(o.y + o.hh - fl) < 8);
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
      if (before[0] === b && !onP(sg.p1, b)) { if (onP(sg.p2, null)) go(after(k), 6); else if (go(sg.p1, 4) && !A.said) { A.said = 1; bndSay(b.id, '我踩着，快过！', 1); } return; }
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
    for (const M of L.movers) { const nx = bndMoverX(M, bnd.t); M.dx = nx - M.x; M.x = nx; }
    bndIndex(G);
    const on = bndOn(G), pressed = {};
    for (const p of L.plates) { let dn = 0; for (const id of G.ids) { const o = bnd.b[id]; if (!o || o.in || o.dead || !o.g) continue; if (Math.abs(o.x - p.x) < p.w / 2 + o.hw - 4 && Math.abs(o.y + o.hh - p.y) < 8 && (!p.heavy || (bnd.mass[id] || 1) > 1)) dn = 1; } if (dn && !p.dn && !on[p.ch]) sfx.tick(); p.dn = dn || (p.heavy && on[p.ch]) ? 1 : 0; if (dn) pressed[p.ch] = 1; }
    for (const d of L.doors) { const want = on[d.ch] || (!d.latch && pressed[d.ch]) ? 1 : 0; d.open += clamp(want - d.open, -h * 4, h * 5); }
    bnd.sol = L.solids.concat(L.doors.filter(d => d.open < 0.8), L.movers.map((M, i) => ({ x: M.x, y: M.y, w: M.w, h: M.h, mi: i })));
    for (const id of G.ids) {
      const b = bnd.b[id]; if (!b || !bndMine(id)) continue;
      b.ai = isBot(id) || id !== me.id || bnd.auto ? 1 : 0;
      if (b.dead) { if (performance.now() - (b.fellAt || 0) > 1500) { b.fellAt = performance.now(); if (!bnd.local && role !== 'host') bndNow({ t: 'bnde', e: { k: 'fall', id, q: bnd.rs }, lk: bnd.lvKey }); } continue; }
      if (b.ai) { if (b.in || bnd.botsOff) { b.ctl.mx = 0; b.ctl.jp = 0; b.ctl.jh = 0; } else bndAI(G, b, h); } else bndInput(G, b); // botsOff：测试用，电脑先不动
      if (b.in) bndInside(G, b, h); else bndPhys(G, b, h);
    }
  }

  // ───── 房主：存档点、过关、下一关（都写进 st.g）─────
  const bndPar = (G, lv) => BND_LV[lv].par * (1 + 0.1 * Math.max(0, (G.n || G.ids.length) - 3));
  const bndStars = (G, lv, t) => (t <= bndPar(G, lv) ? 3 : t <= bndPar(G, lv) * 1.8 ? 2 : 1);
  const bndInExit = (G, id) => { const o = bnd.b[bnd.root[id]], E = bnd.L.exit; return !!(o && E && !o.dead && o.x > E.x && o.x < E.x + E.w && o.y > E.y - 40); };
  function bndMutNext(st, skip) { // 下一关（skip = 跳过这关，0 颗星）
    const g = st.g; g.res = g.res || []; if (skip) g.res[g.lv] = { t: 0, s: 0, skip: 1 };
    for (let j = 0; j < g.lv; j++) if (!g.res[j]) g.res[j] = { t: 0, s: 0, skip: 1 };
    g.vote = {}; g.on = {}; g.key = null; g.cp = 0; g.rs = 0; g.lf = 0; g.rn = 0;
    if (g.lv >= BND_LV.length - 1) { g.ph = 'over'; const hum = g.ids.filter(id => !isBot(id)); if (g.res.some(r => r && !r.skip) && hum.length) awardTeam(st, hum, 2); return; }
    g.lv++; g.ph = 'play';
    for (const p of st.players) if (!p.bot && !isBot(p.id) && isOn(p.id) && !g.ids.includes(p.id) && g.ids.length < 8) g.ids.push(p.id); // 中途进来的人：下一关一起绑上
    g.n = g.ids.length;
  }
  function bndMutRestart(st) { const g = st.g; g.vote = {}; g.on = {}; g.key = null; g.cp = 0; g.rs = 0; g.lf = 0; g.rn = (g.rn || 0) + 1; g.ph = 'play'; }
  function bndVote(kind) { // 投票：这关重来 / 跳过（房主按了马上算；其他人过半才算）
    const lk = bnd && bnd.lvKey; if (!lk) return;
    bndSave(st => { const g = st.g; if (!g || bndKey(g) !== lk || g.ph !== 'play') return false; g.vote = g.vote || {}; const v = (g.vote[kind] = g.vote[kind] || {}); v[me.id] = 1;
      const hum = g.ids.filter(id => !isBot(id) && isOn(id)), yes = hum.filter(id => v[id]).length;
      if (role === 'host' || yes > hum.length / 2) { if (kind === 'skip') bndMutNext(st, true); else bndMutRestart(st); } });
  }
  function bndNextLv() { const lk = bnd.lvKey; bndSave(st => { const g = st.g; if (!g || bndKey(g) !== lk || g.ph !== 'clear') return false; bndMutNext(st, false); }); }
  function bndHost(G) {
    const lk = bnd.lvKey;
    for (const id of G.ids) { const o = bnd.b[id]; if (!o) continue; const was = bnd.prevIn[id] || null; if (o.in && o.in !== was) { bnd.stat.eat[id] = (bnd.stat.eat[id] || 0) + 1; bnd.stat.ate[o.in] = (bnd.stat.ate[o.in] || 0) + 1; } bnd.prevIn[id] = o.in; } // 谁被吞了几次
    if (G.ph === 'clear') { if (fx.t('bndc:' + lk) > (bnd.speed > 1 ? 250 : 5000) && fx.once('bndn:' + lk)) bndNextLv(); return; }
    if (G.ph !== 'play') return;
    if (bnd.done > (G.cp || 0) && bnd.cpSent < bnd.done) { const cp = (bnd.cpSent = bnd.done); bndSave(st => { const g = st.g; if (!g || bndKey(g) !== lk || (g.cp || 0) >= cp) return false; g.cp = cp; }); } // 全部人过了一个机关：存档
    if (!bnd.clearSent && G.ids.every(id => bndInExit(G, id) && bnd.b[bnd.root[id]].g)) {
      bnd.clearSent = 1; const t = +bnd.t.toFixed(1), stat = bnd.stat; bnd.stat = { eat: {}, ate: {} };
      bndSave(st => { const g = st.g; if (!g || bndKey(g) !== lk || g.ph !== 'play') return false; g.res = g.res || []; g.res[g.lv] = { t, s: bndStars(g, g.lv, t), f: g.lf || 0 }; g.ph = 'clear';
        g.eat = g.eat || {}; g.ate = g.ate || {}; for (const id in stat.eat) g.eat[id] = (g.eat[id] || 0) + stat.eat[id]; for (const id in stat.ate) g.ate[id] = (g.ate[id] || 0) + stat.ate[id]; });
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
    if (bnd.local || role === 'host') bndHost(G);
    if (!bnd.local && now - (bnd.sent || 0) >= BND.SEND && G.ph === 'play') { bnd.sent = now; bndSendAll(G); }
    for (const f of bnd.fx) f.t += dt; bnd.fx = bnd.fx.filter(f => f.t < 0.6);
    bndDraw(G, now, dt); bndHud(G, now);
  }

  // ───── 画面 ─────
  const bndFmt = t => { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const bndShade = (hex, k) => { const n = parseInt(String(hex).slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function bndBlob(ctx, G, o, now) { // 一只团子（自己画的角色：圆身体、大眼睛、小脚；胖的时候肚子里看得到人）
    const col = pcolor(o.id), fat = (bnd.mass[o.id] || 1) > 1, kid = fat ? bnd.b[bndKid(G, o.id)] : null;
    const sq = o.sq || 0, air = o.g ? 0 : clamp((o.vy || 0) / 900, -0.25, 0.25), wob = kid && kid.wig ? Math.sin(now / 35) * 3 : 0;
    const rx = (o.hw + 3) * (1 + sq * 0.16 - Math.abs(air) * 0.3), ry = o.hh * (1 - sq * 0.16 + Math.abs(air) * 0.35), x = o.x + wob, y = o.y + (o.hh - ry), f = o.face || 1;
    const st = o.g && o.inp ? Math.sin(o.walk) : 0;
    ctx.fillStyle = bndShade(col, 0.45); ctx.beginPath(); ctx.ellipse(x - 7 + st * 4, o.y + o.hh - 2, 6, 3.6, 0, 0, 7); ctx.ellipse(x + 7 - st * 4, o.y + o.hh - 2, 6, 3.6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.strokeStyle = bndShade(col, 0.5); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.ellipse(x - f * 5, y - ry * 0.45, rx * 0.4, ry * 0.22, -0.4 * f, 0, 7); ctx.fill();
    if (kid) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(x - f * 2, y + 7, 10.5, 0, 7); ctx.fill(); ctx.fillStyle = pcolor(kid.id); ctx.beginPath(); ctx.arc(x - f * 2 + wob * 0.6, y + 8, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - f * 2 - 3 + wob * 0.6, y + 6, 2.4, 0, 7); ctx.arc(x - f * 2 + 3 + wob * 0.6, y + 6, 2.4, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x - f * 2 - 3 + wob * 0.6, y + 6, 1.1, 0, 7); ctx.arc(x - f * 2 + 3 + wob * 0.6, y + 6, 1.1, 0, 7); ctx.fill(); }
    const ey = y - ry * 0.3, look = o.reel ? -2 : 0;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + f * 4 - 6, ey, 5.4, 0, 7); ctx.arc(x + f * 4 + 6, ey, 5.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b1b28'; ctx.beginPath(); ctx.arc(x + f * 6 - 6, ey + look, 2.5, 0, 7); ctx.arc(x + f * 6 + 6, ey + look, 2.5, 0, 7); ctx.fill();
    const mo = o.mouth || 0;
    if (mo > 0.15) { ctx.fillStyle = '#5a1030'; ctx.beginPath(); ctx.ellipse(x + f * 5, y + ry * 0.2, 4 + mo * 7, 2 + mo * 8, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.ellipse(x + f * 5, y + ry * 0.2 + mo * 4, 3 + mo * 3, 1 + mo * 3, 0, 0, 7); ctx.fill(); }
    else if (!kid) { ctx.strokeStyle = '#3b1d1d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + f * 5, y + ry * 0.12, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    else { ctx.fillStyle = 'rgba(255,120,150,.55)'; ctx.beginPath(); ctx.arc(x + f * 4 - 11, ey + 8, 3.5, 0, 7); ctx.arc(x + f * 4 + 11, ey + 8, 3.5, 0, 7); ctx.fill(); }
  }
  function bndDraw(G, now, dt) {
    const cv = bnd.canvas, par = cv.parentElement; if (!par) return;
    const W = par.clientWidth, H = par.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (W < 10 || H < 10) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const L = bnd.L, land = W > H * 1.25 && H < 560, top = land ? 44 : 80, bot = land ? 12 : 150, on = bndOn(G);
    const roots = G.ids.filter(id => bnd.root[id] === id && bnd.b[id] && !bnd.b[id].dead).map(id => bnd.b[id]), mine = G.ids.includes(me.id) ? bnd.b[bnd.root[me.id]] : null;
    // 镜头：把全部人框进来；太散了就跟着我，其他人用箭头
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const o of roots) { x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y); }
    if (!roots.length) { x0 = x1 = L.spawn.x; y0 = y1 = 0; }
    if (L.key && !bndKeyId(G) && x1 > L.key.x - 280 && x0 < L.key.x + 200) y0 = Math.min(y0, L.key.y - 20); // 钥匙在上面：镜头要看得到
    const sMin = land ? 0.45 : 0.42, sMax = land ? 0.85 : 0.8; let s = Math.min(sMax, W / (x1 - x0 + 230), (H - top - bot) / (y1 - y0 + 210)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (s < sMin) { s = sMin; if (mine && !mine.dead) { cx = clamp(mine.x, x0, x1); cy = clamp(mine.y, y0, y1); } }
    const cam = bnd.cam || (bnd.cam = { x: cx, y: cy, s }), kc = Math.min(1, dt * 5); cam.x += (cx - cam.x) * kc; cam.y += (cy - cam.y) * kc; cam.s += (s - cam.s) * Math.min(1, dt * 3);
    const oy = top + (H - top - bot) * 0.56, SX = x => (x - cam.x) * cam.s + W / 2, SY = y => (y - cam.y) * cam.s + oy; bnd.view = { SX, SY, W, H, top, bot };
    const vx0 = cam.x - W / 2 / cam.s - 40, vx1 = cam.x + W / 2 / cam.s + 40;
    // 天空、远山
    const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#6fbdf2'); sky.addColorStop(0.7, '#cfeeff'); sky.addColorStop(1, '#f3e9c9'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(W * 0.8, top + 40, 26, 0, 7); ctx.fill();
    for (const [k, c, base, amp] of [[0.12, '#a9d8a0', 0.62, 46], [0.28, '#7cc27a', 0.74, 36]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, H); for (let px = 0; px <= W + 20; px += 20) { const wx = px + cam.x * k; ctx.lineTo(px, H * base - Math.sin(wx / 130) * amp - Math.sin(wx / 47) * amp * 0.3); } ctx.lineTo(W, H); ctx.fill(); }
    ctx.save(); ctx.translate(W / 2, oy); ctx.scale(cam.s, cam.s); ctx.translate(-cam.x, -cam.y);
    // 出口
    const E = L.exit; if (E && E.x < vx1 && E.x + E.w > vx0) { const gl = 0.5 + 0.5 * Math.sin(now / 300); ctx.fillStyle = `rgba(255,214,90,${0.18 + gl * 0.12})`; ctx.fillRect(E.x, E.y, E.w, E.h); ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.strokeRect(E.x, E.y, E.w, E.h); ctx.setLineDash([]); ctx.font = '44px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('🚪', E.x + E.w / 2, E.y + 4); }
    // 风
    for (const w of L.winds) { if (w.x > vx1 || w.x + w.w < vx0) continue; ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(w.x, w.y, w.w, w.h); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let j = 0; j < 9; j++) { const yy = w.y + 20 + j * 31, ph = ((now / 4 + j * 53) % (w.w + 60)), xx = w.x + w.w + 20 - ph; ctx.beginPath(); ctx.moveTo(Math.min(w.x + w.w, xx + 34), yy); ctx.lineTo(Math.max(w.x, xx), yy); ctx.stroke(); } ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🌬️', w.x + w.w + 24, w.y + w.h - 60); }
    // 地、墙
    for (const sd of L.solids) { if (sd.x > vx1 || sd.x + sd.w < vx0) continue;
      if (sd.frame) { ctx.fillStyle = '#7d8597'; ctx.fillRect(sd.x, sd.y, sd.w, sd.h); ctx.fillStyle = '#5c6478'; ctx.fillRect(sd.x, sd.y + sd.h - 12, sd.w, 12); continue; }
      ctx.fillStyle = '#8a5a35'; ctx.fillRect(sd.x, sd.y, sd.w, sd.h); ctx.fillStyle = '#6f4527'; for (let yy = sd.y + 40; yy < sd.y + Math.min(sd.h, 700); yy += 56) ctx.fillRect(sd.x, yy, sd.w, 5);
      if (!sd.edge) { ctx.fillStyle = '#4fae45'; ctx.fillRect(sd.x, sd.y, sd.w, 11); ctx.fillStyle = '#7bd866'; ctx.fillRect(sd.x, sd.y, sd.w, 4); } }
    // 牌子
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const sg of L.signs) { if (sg.x < vx0 - 80 || sg.x > vx1 + 80) continue; ctx.font = '800 15px sans-serif'; const tw = ctx.measureText(sg.t).width + 16; ctx.fillStyle = '#6f4527'; ctx.fillRect(sg.x - 3, sg.y - 40, 6, 40); ctx.fillStyle = '#e9c58a'; ctx.strokeStyle = '#6f4527'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(sg.x - tw / 2, sg.y - 70, tw, 30, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3a2300'; ctx.fillText(sg.t, sg.x, sg.y - 54); }
    // 板、门、船、钥匙
    for (const p of L.plates) { const c = p.heavy ? '#e03131' : '#2f9e44', dn = p.dn ? 3 : 9; ctx.fillStyle = bndShade(c, 0.6); ctx.fillRect(p.x - p.w / 2 - 3, p.y - 3, p.w + 6, 5); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(p.x - p.w / 2, p.y - dn, p.w, dn, 3); ctx.fill(); if (p.heavy && !p.dn) { ctx.font = '800 11px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('胖', p.x, p.y - 4); } }
    for (const d of L.doors) { if (d.x > vx1 || d.x + d.w < vx0) continue; const hh = d.h * (1 - d.open), c = d.lock ? '#f2b705' : d.latch ? '#e03131' : '#2f9e44'; if (hh > 2) { ctx.fillStyle = '#9c6b3f'; ctx.fillRect(d.x, d.y, d.w, hh); ctx.fillStyle = c; ctx.fillRect(d.x + 4, d.y, d.w - 8, hh); ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let yy = d.y + 14; yy < d.y + hh - 6; yy += 26) ctx.fillRect(d.x + 4, yy, d.w - 8, 4); } if (d.lock && d.open < 0.5) { ctx.font = '22px sans-serif'; ctx.fillText('🔒', d.x + d.w / 2, d.y + d.h * 0.45); } }
    for (const M of L.movers) { ctx.fillStyle = '#b0773c'; ctx.beginPath(); ctx.roundRect(M.x, M.y, M.w, M.h, 6); ctx.fill(); ctx.fillStyle = '#d9a05b'; ctx.fillRect(M.x + 3, M.y, M.w - 6, 6); ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let xx = M.x + 26; xx < M.x + M.w - 8; xx += 28) ctx.fillRect(xx, M.y, 3, M.h); ctx.font = '26px sans-serif'; ctx.textBaseline = 'bottom'; ctx.fillText('⛵', M.x + M.w / 2, M.y + M.h + 34); ctx.textBaseline = 'middle'; }
    const kh = bndKeyId(G), kr = kh && bnd.b[bnd.root[kh]];
    if (L.key && (!kh || kr)) { const kx = kh ? kr.x : L.key.x, ky = kh ? kr.y - kr.hh - 34 : L.key.y + Math.sin(now / 260) * 5; if (!kh) { ctx.fillStyle = 'rgba(255,224,102,.45)'; ctx.beginPath(); ctx.arc(kx, ky, 24 + Math.sin(now / 200) * 3, 0, 7); ctx.fill(); } if (!on.lock) { ctx.font = '28px sans-serif'; ctx.fillText('🔑', kx, ky); } }
    // 绳子
    ctx.lineCap = 'round';
    for (let j = 0; j < G.ids.length - 1; j++) { const a = bnd.b[bnd.root[G.ids[j]]], b = bnd.b[bnd.root[G.ids[j + 1]]]; if (!a || !b || a === b || a.dead || b.dead) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y), tight = clamp((d - BND.ROPE) / (BND.MAX - BND.ROPE), 0, 1), sag = Math.min(26, Math.max(0, BND.ROPE - d) * 0.2) + 3, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 4 + sag * 2;
      ctx.strokeStyle = 'rgba(60,35,10,.8)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(a.x, a.y + 4); ctx.quadraticCurveTo(mx, my, b.x, b.y + 4); ctx.stroke();
      ctx.strokeStyle = tight > 0 ? `rgb(255,${Math.round(200 - tight * 150)},${Math.round(120 - tight * 90)})` : '#f1d08a'; ctx.lineWidth = 3; ctx.setLineDash([9, 5]); ctx.beginPath(); ctx.moveTo(a.x, a.y + 4); ctx.quadraticCurveTo(mx, my, b.x, b.y + 4); ctx.stroke(); ctx.setLineDash([]); }
    for (const o of roots) if (o.x > vx0 - 40 && o.x < vx1 + 40) bndBlob(ctx, G, o, now);
    // 特效
    for (const f of bnd.fx) { const k = f.t / 0.6; if (f.k === 'gulp') { ctx.strokeStyle = `rgba(255,120,170,${1 - k})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(f.x, f.y, 46 * (1 - k) + 8, 0, 7); ctx.stroke(); } else if (f.k === 'spit') { ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 4; for (const da of [-0.35, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(f.x + Math.cos(f.a + da) * (20 + k * 30), f.y + Math.sin(f.a + da) * (20 + k * 30)); ctx.lineTo(f.x + Math.cos(f.a + da) * (34 + k * 60), f.y + Math.sin(f.a + da) * (34 + k * 60)); ctx.stroke(); } } else { ctx.font = '18px sans-serif'; ctx.globalAlpha = 1 - k; ctx.fillText('💢', f.x + 22, f.y - 24 - k * 16); ctx.globalAlpha = 1; } }
    // 瞄准：箭头 + 会飞去哪里
    const A = bnd.aim; if (A && mine && bndKid(G, mine.id)) { const v = BND.SPIT * A.p; let px = mine.x, py = mine.y - 4, vx = Math.cos(A.a) * v, vy = Math.sin(A.a) * v; ctx.fillStyle = '#fff'; for (let j = 0; j < 26; j++) { for (let q = 0; q < 3; q++) { vy += BND.G / 60; px += vx / 60; py += vy / 60; } if (bndSolid(px, py + 10)) break; ctx.globalAlpha = 1 - j / 30; ctx.beginPath(); ctx.arc(px, py, 4, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(mine.x + Math.cos(A.a) * 26, mine.y - 4 + Math.sin(A.a) * 26); ctx.lineTo(mine.x + Math.cos(A.a) * (40 + A.p * 40), mine.y - 4 + Math.sin(A.a) * (40 + A.p * 40)); ctx.stroke(); }
    ctx.restore();
    // 名字、喊话（字不跟着缩小）
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    for (const o of roots) { const sx = SX(o.x), sy = SY(o.y - o.hh) - 5; if (sx < -40 || sx > W + 40) continue; const isMe = mine === o, mem = bnd.mem[o.id] || [o.id];
      ctx.font = `800 ${isMe ? 13 : 11}px sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.fillStyle = isMe ? '#ffe066' : '#fff'; const nm = isMe ? (o.id === me.id ? '▼ 你' : '▼ 你在里面') : pname(o.id).slice(0, 5) + (mem.length > 1 ? ' +' + (mem.length - 1) : ''); ctx.strokeText(nm, sx, sy); ctx.fillText(nm, sx, sy);
      let by = sy - 16; for (const id of mem) { const sy2 = bnd.say[id]; if (!sy2 || sy2.until < now) continue; ctx.font = '800 14px sans-serif'; const tw = ctx.measureText(sy2.s).width + 14; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(clamp(sx - tw / 2, 4, W - tw - 4), by - 24, tw, 24, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#222'; ctx.fillText(sy2.s, clamp(sx, 4 + tw / 2, W - tw / 2 - 4), by - 4); by -= 28; } }
    // 画面外的队友：边上的箭头
    for (const o of roots) { if (o === mine) continue; const sx = SX(o.x), sy = SY(o.y); if (sx >= 6 && sx <= W - 6 && sy >= top && sy <= H - bot) continue; const ax = clamp(sx, 20, W - 20), ay = clamp(sy, top + 16, H - bot - 16), an = Math.atan2(sy - ay, sx - ax);
      ctx.fillStyle = pcolor(o.id); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ax, ay, 13, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax + Math.cos(an) * 21, ay + Math.sin(an) * 21); ctx.lineTo(ax + Math.cos(an + 2.5) * 13, ay + Math.sin(an + 2.5) * 13); ctx.lineTo(ax + Math.cos(an - 2.5) * 13, ay + Math.sin(an - 2.5) * 13); ctx.fill(); ctx.fillStyle = '#111'; ctx.font = '800 12px sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText(pname(o.id).slice(0, 1), ax, ay + 1); ctx.textBaseline = 'bottom'; }
    const meB = bnd.b[me.id]; if (meB && meB.in) { const g2 = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.7); g2.addColorStop(0, 'rgba(255,120,160,0)'); g2.addColorStop(1, 'rgba(160,20,70,.78)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H); } // 我在肚子里
  }
  function bndHud(G, now) {
    const set = (id, h) => { const e = document.getElementById(id); if (e && e.__bnd !== h) { e.__bnd = h; e.innerHTML = h; } };
    const n = G.ids.length, inN = G.ids.filter(id => bndInExit(G, id)).length, meB = bnd.b[me.id], kid = meB ? bndKid(G, me.id) : null;
    set('bndTime', '⏱ ' + bndFmt(bnd.t)); set('bndExit', `🚪 ${inN}/${n}`);
    const chips = []; for (const id of G.ids) { const o = bnd.b[id]; if (o && o.in) chips.push(`<i>🫃 ${esc(pname(o.in).slice(0, 5))} 吞了 ${esc(pname(id).slice(0, 5))}</i>`); }
    const kh = bndKeyId(G); if (kh && bnd.L.key && !bndOn(G).lock) chips.push(`<i style="background:rgba(240,140,0,.9)">🔑 在 ${esc(pname(kh).slice(0, 5))} 身上</i>`);
    const hum = G.ids.filter(id => !isBot(id) && isOn(id)).length; for (const [k, t] of [['skip', '⏭ 想跳过'], ['re', '↺ 想重来']]) { const c = Object.keys((G.vote || {})[k] || {}).length; if (c) chips.push(`<i style="background:rgba(51,65,92,.92)">${t} ${c}/${hum}</i>`); }
    set('bndBelly', chips.join(''));
    let msg = ''; if (bnd.msg && bnd.msg.until > now) msg = bnd.msg.h; else if (meB && meB.in) msg = `你在 ${esc(pname(meB.in))} 的肚子里<small>◀ ▶ 捣乱 · 连按 3 下 ⬆ 逃出来</small>`; else if (G.ph === 'play' && bnd.t < 2.4) msg = `第 ${G.lv + 1} 关 · ${BND_LV[G.lv].n}`;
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
    const d = document.createElement('div'); d.id = 'bndPop'; d.innerHTML = `<button id="bndRe">↺ 这关重来</button><button id="bndSkip">⏭ 跳过这关</button><small>${role === 'host' ? '你是房主：按了马上算' : '过半的人按了才算'}</small>`; cv.appendChild(d);
    $('#bndRe').onclick = () => { d.remove(); bndVote('re'); }; $('#bndSkip').onclick = () => { d.remove(); bndVote('skip'); };
  }
  function bndSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (bnd && bnd.key === key) return bnd; bndStop();
    bnd = { key, canvas: document.createElement('canvas'), b: {}, L: null, lvKey: '', t: 0, acc: 0, last: performance.now(), keys: {}, mv: 0, tmv: 0, tj: null, jh: false, jq: 0, eatQ: 0, aim: null, fx: [], say: {}, ask: {}, onL: {}, keyL: null, rs: 0, speed: 1, auto: 0, local: false, root: {}, mem: {}, mass: {}, sol: [], segT: {}, done: 0, stat: { eat: {}, ate: {} }, prevIn: {}, fell: {} };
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
    icon: '🪢', name: '绑在一起', sub: '大家绑一条绳子合作闯关：踩头、吞队友再吐出去、压板开门', tags: ['合作', '动作'], color: '#f08c00', min: 1, max: 8, chips: false, full: true,
    how: '全部人用一条橡皮绳串成一串，要全部人走进 🚪 才过关，一共 8 关，每关教一样新东西。◀ ▶ 走，⬆ 跳。可以站在别人头上。按住 ⬆ = 沿着绳子爬向已经站稳的队友（他在你上面，或者你在半空）。😋 = 把旁边的人吞进肚子：你会变胖（走慢、跳矮，但压得下 🔴 红板、不怕风）。肚子里有人时点一下 😋 = 往前吐；按住拖 = 瞄准（拖越远越大力），放手把他吐上高台、吐过大坑、吐去拿钥匙。被吞的人可以左右捣乱，连按 3 下 ⬆ 逃出来。🟢 绿板要有人站着门才开。有人掉到最下面，全队回到上一个存档点（过了一个机关就存档）。不会失败，只算时间和 ⭐。卡住了可以按右上角 ⋯ 投票「这关重来」或「跳过这关」（房主按了马上算）。一个人玩会加 2 个电脑队友，它们会踩板、当垫脚、被你吞。喊「吐我！」电脑会把你吞了吐过去。电脑键盘：A D 走，W / 空格跳，J 吞 / 吐（按住 J 用 W S 调方向）。',
    defaults: { lv: 1 },
    settings(V) { const o = gopt(V, 'bond'), lv = clamp(+o.lv || 1, 1, BND_LV.length); return `<label>从第几关开始</label><div class="seg" style="flex-wrap:wrap">${BND_LV.map((l, j) => `<button class="${lv === j + 1 ? 'on' : ''}" data-opt="bond:lv:${j + 1}">${j + 1}</button>`).join('')}</div><p class="hint">第 ${lv} 关：${BND_LV[lv - 1].n}。第一次玩从第 1 关开始，每关教一样新东西。</p>`; },
    start(st, ids) {
      ids = ids.slice(0, 8); const o = gopt(st, 'bond'); let k = st.players.filter(p => p.bot).length;
      const bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); return id; };
      if (ids.filter(id => !isBot(id)).length <= 1 && !o.min2) while (ids.length < 3) ids.push(bot()); // 一个人玩：加电脑队友，凑 3 个
      while (ids.length < 2) ids.push(bot());
      return { ids, n: ids.length, seed: Math.floor(Math.random() * 1e9), lv: clamp((+o.lv || 1) - 1, 0, BND_LV.length - 1), ph: 'play', cp: 0, rs: 0, rn: 0, lf: 0, on: {}, key: null, falls: {}, eat: {}, ate: {}, res: [], vote: {}, t0: Date.now() };
    },
    view: st => st.g, stop: bndStop,
    onMsg(m) {
      const G = bndG(); if (!bnd || !G || !bnd.L) return;
      if (m.t === 'bndm' || m.t === 'bndb') {
        if (m.lk !== bnd.lvKey) return;
        if (m.id === S.hostId && m.id !== me.id && m.e != null) { const d = m.e - bnd.t; bnd.t += Math.abs(d) > 1 ? d : d * 0.1; } // 时间跟房主对（船的位置才会一样）
        if (m.t === 'bndm') bndNetBody(G, m.id, m.p, false); else for (const id in m.b) bndNetBody(G, id, m.b[id], true);
        return;
      }
      if (m.t === 'bndx') { const o = bnd.b[m.id]; if (o && bndMine(m.id)) bndGoIn(G, o, m.by); return; }
      if (m.t === 'bnds') { if (bndMine(m.id)) bndFly(G, m); const hd = bnd.b[m.by]; if (hd && !bndMine(m.by)) { hd.mouth = 1; bndFx('spit', hd.x, hd.y, m.a); sfx.whoosh(); } return; }
      if (m.t === 'bnde') { if (m.lk !== bnd.lvKey || !m.e) return; bndApply(m.e); if (role === 'host') bndCommit(m.e); return; }
      if (m.t === 'bndq') { if (m.id !== me.id) bndSay(m.id, String(m.s || '').slice(0, 12)); }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), host = role === 'host', lv = BND_LV[g.lv] || BND_LV[0], res = g.res || [], last = g.lv >= BND_LV.length - 1;
      let card = '';
      if (g.ph === 'clear') { const r = res[g.lv] || { s: 1, t: 0 }; card = `<div class="bnd-card" id="bndClear"><h3>🎉 第 ${g.lv + 1} 关过了！</h3><div class="bnd-st">${'⭐'.repeat(r.s)}${'☆'.repeat(3 - r.s)}</div><p>用时 ${bndFmt(r.t)}${r.f ? ` · 掉下去 ${r.f} 次` : ' · 没人掉下去'}</p><p>${last ? '全部通关！' : `下一关：${esc(BND_LV[g.lv + 1].n)}`}</p>${host ? `<button class="btn gold big" id="bndNext">${last ? '看成绩 🏆' : '下一关 ▶'}</button>` : '<p>马上自动下一关…</p>'}</div>`; }
      if (g.ph === 'over') {
        const stars = res.reduce((s, r) => s + (r ? r.s : 0), 0), tt = res.reduce((s, r) => s + (r ? r.t : 0), 0), done = res.filter(r => r && !r.skip).length;
        const topOf = o => { const e = Object.entries(o || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0]; return e ? `${esc(pname(e[0]))}（${e[1]} 次）` : '没有人'; };
        card = `<div class="bnd-card" id="bndOver"><h3>🪢 ${done >= BND_LV.length ? '全部通关！' : `过了 ${done} 关`}</h3><div class="bnd-st">⭐ ${stars}<small style="font-size:14px;letter-spacing:0"> / ${BND_LV.length * 3}</small></div><p>总时间 ${bndFmt(tt)} · ${g.ids.length} 个人绑在一起</p>
          ${BND_LV.map((l, j) => { const r = res[j]; return r ? `<div class="bnd-row"><span>第 ${j + 1} 关 ${esc(l.n)}</span><b>${r.skip ? '跳过' : '⭐'.repeat(r.s) + ' ' + bndFmt(r.t)}</b></div>` : ''; }).join('')}
          <div class="bnd-aw"><span>🫃 被吞最多：<b>${topOf(g.eat)}</b></span><span>😋 最爱吞人：<b>${topOf(g.ate)}</b></span><span>🕳️ 掉下去最多：<b>${topOf(g.falls)}</b></span></div>
          ${host ? '<button class="btn gold big" id="bndAgain">再玩一次</button><button class="btn" id="bndLobby">回大厅</button>' : '<p>等房主</p>'}</div>`;
      }
      const pad = inG && g.ph === 'play' ? `<div id="bndShout">${BND.SHOUT.map((s, j) => `<button data-bndsay="${j}">${s}</button>`).join('')}</div><div class="bnd-pad"><div id="bndMove"><b>◀</b><b>▶</b></div><div class="bnd-btns"><button class="bnd-b" id="bndEat"><span>😋</span><small>吞</small></button><button class="bnd-b" id="bndJump"><span>⬆</span><small>跳 · 按住爬</small></button></div></div>` : '';
      return {
        html: `<div class="cv" id="bndCv"><div class="bnd-hud"><div class="bnd-hl"><div id="bndLv">第 ${g.lv + 1}/${BND_LV.length} 关 · ${esc(lv.n)}</div><div id="bndGoal">${g.ph === 'over' ? '' : lv.goal}</div></div><div class="bnd-hr"><span id="bndTime">⏱ 0:00</span><span id="bndExit">🚪 0/${g.ids.length}</span>${g.ph === 'play' && inG ? '<button id="bndMenuB" aria-label="重来或跳过">⋯</button>' : ''}</div></div><div id="bndBelly"></div><div id="bndMsg"></div>${pad}${card}</div>`,
        bind() {
          const s = bndSetup(V), cv = $('#bndCv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          on('bndNext', bndNextLv); on('bndAgain', lobby.start); on('bndLobby', lobby.toLobby); on('bndMenuB', bndPop);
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
