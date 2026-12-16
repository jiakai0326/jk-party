  // ═════════ 🪝 勾勾乐（2026-12-16 加；同天改 3D 英雄 + 道具 + 组队；再加地图草丛、按住闪现、钩子前摇、要勾的吞噬 / 净化、五局三胜）═════════
  // 俯视的大乱斗：左手摇杆走路（电脑 WASD / 方向键）。右手：
  //  · 👊 打：近身打一下（2.5 秒一次，会自己对准最近的敌人；打被勾晕的人 = 连招）
  //  · ⚡ 闪现：按住 = 方向自己转圈（可以拖），放手闪过去（10 秒一次）
  //  · 🪝 勾：按住 = 方向自己转圈（可以拖），放手后前摇 0.22 秒才射出；勾到人 = 大伤害 + 拉到你面前 + 晕。钩子在飞 / 在拉的时候可以闪，被拉的人跟着你走（闪 + 勾、勾 + 往后闪拉更远）
  //  · ✨ 净化：这一局勾到 ✨ 才有。按了解晕 / 解被拉 / 被吞出来，3 秒内挡掉一个钩子，20 秒一次
  // 开局先「选英雄」（4 个自己设计的角色，只是外观不同），再开打。3 张地图（房主选或随机）：草丛里离敌人远就看不到你（出手会现身）。
  // 地上会长道具，走过去就捡：❤️ 补血、🛡️ 护盾、👟 加速、🔄 冷却重置。地图边缘会长 😋 吞噬、✨ 净化：走过去不算，要用钩子勾到才拿得到。
  //  · 😋 吞噬：下一勾勾到人 = 把他吞进肚子 2.4 秒，一直扣血，吐出来还晕一下（一次性）
  // 房主可以选「⚔️ 纯对决」：平地、没有石头 / 草丛 / 道具，只靠走位、钩子、闪现、打。
  // 横屏（手机打横）：按钮缩小、选英雄放右边、倒数 / 比分放中间那条，不给按钮盖住；刘海用 safe-area 让开。
  // 五局三胜：有人倒下，剩一个人（组队 = 剩一队）就赢这局，下一局大家满血重来；中间看比分 + 3-2-1。一局 60 秒，时间到比血。
  // 不可以延迟：自己的走路、出招、钩子、捡道具全部在自己手机算（按下去马上动），只广播结果：
  //  · 'gom' 位置（50ms 一次，排队时只留最新），别人那边插值平滑
  //  · 'gof' 我射出钩子（起点 + 方向），别人照着画同一条钩子
  //  · 'gox' 打中：出手的人那边判定 → 被打的人自己扣血 / 被拉 / 晕 / 被吞 / 护盾或净化挡；其他人照着画
  //  · 'gob' 闪现 / 倒下：别人那边直接跳过去，不会滑过去
  //  · 'goi' 我捡到道具：自己马上有效果；房主把它从地上拿掉（st.g.items），道具也是房主放的
  //  · 'goc' 我按了净化：别人那边马上停止拉我
  // 电脑由房主算；别人打中电脑也是送 'gox'，房主那边扣。画面：three.js（用镜头大逃杀的 cmLoad3()）画 3D，载不到 / 太卡就画 2D。
  const GOU = { W: 1400, H: 1100, R: 24, SPD: 270, AIM_SPD: 0.7, HP: 100, WIN: 3, R_TIME: 60, CD1: 3.2, CDN: 4.4, PICK_T: 12,
    P_CD: 2.5, P_RANGE: 82, P_DMG: 10, P_COMBO: 14, P_ARC: 1.4, P_KB: 46, P_LUNGE: 22, // 👊 打（1 技能）：有冷却；打被勾晕的人 +14（连招）
    F_CD: 10, F_DIST: 200, // ⚡ 闪现：按住瞄、放手闪
    H_CD: 3.5, H_SPD: 1100, H_BACK: 1500, H_RANGE: 540, H_DMG: 35, H_STUN: 1.2, H_SPIN: 4.2, H_HIT: 22, H_WIND: 0.22, // 🪝 勾（H_SPIN 弧度 / 秒 ≈ 1.5 秒转一圈；H_WIND 放手到射出的前摇）
    IT_FIRST: 4, IT_EVERY: 7, IT_MAX: 3, IT_R: 26, HEAL: 35, SHIELD: 40, SHIELD_T: 8, SPD_T: 5, SPD_K: 1.45, // 走过去捡的道具
    EG_FIRST: 6, EG_EVERY: 9, EG_MAX: 2, EAT_T: 2.4, EAT_DMG: 8, EAT_TICK: 0.4, CL_T: 3, CL_CD: 20, // 要勾的道具：😋 吞噬（吞 2.4 秒，每 0.4 秒 -8）、✨ 净化
    SEE: 110, REV: 1, // 草丛：敌人离你 110 以内才看得到；出手后现身 1 秒
    INV: 1.2, SEND: 50, BOT_SPD: 0.78, STOP_P: 0.06, STOP_H: 0.09 }; // STOP：打中那一下画面停一下，才有「打到」的感觉
  // 地图：石头挡人、挡钩子；草丛可以躲
  const GOU_MAPS = {
    plaza: { n: '草地广场', e: '🌳', rocks: [[400, 330, 56], [1000, 330, 56], [700, 550, 74], [400, 770, 56], [1000, 770, 56]], bush: [[250, 550, 62], [1150, 550, 62], [700, 250, 56], [700, 850, 56]], th: { s: ['#4f9d4a', '#5aa953'], path: '#c9a774', plaza: '#b8b0a0', rock: 0x8a94a3, out: 0x1c3a26 } },
    forest: { n: '草丛森林', e: '🌿', rocks: [[480, 420, 46], [920, 420, 46], [480, 680, 46], [920, 680, 46], [700, 550, 40]], bush: [[330, 300, 72], [1070, 300, 72], [330, 800, 72], [1070, 800, 72], [700, 330, 64], [700, 770, 64], [560, 550, 56], [840, 550, 56]], th: { s: ['#3b8040', '#44894a'], path: '#a8875a', plaza: '#8d9a6e', rock: 0x7d8a72, out: 0x163020 } },
    canyon: { n: '石头峡谷', e: '🏜️', rocks: [[380, 380, 48], [470, 380, 48], [560, 380, 48], [840, 380, 48], [930, 380, 48], [1020, 380, 48], [380, 720, 48], [470, 720, 48], [560, 720, 48], [840, 720, 48], [930, 720, 48], [1020, 720, 48], [700, 550, 50]], bush: [[700, 230, 60], [700, 870, 60], [250, 550, 64], [1150, 550, 64], [700, 380, 46], [700, 720, 46]], th: { s: ['#c98f55', '#d19a60'], path: '#e6c38f', plaza: '#b98a63', rock: 0xa0715a, out: 0x3a2a1c } },
  };
  GOU_MAPS.flat = { n: '平地对决', e: '⚔️', rocks: [], bush: [], th: GOU_MAPS.plaza.th }; // ⚔️ 纯对决用：什么都没有
  const GOU_MK = ['plaza', 'forest', 'canyon']; // 可以选 / 随机的地图（平地只给纯对决）
  let GM = GOU_MAPS.plaza; // 现在这局的地图（gouSetup 设定）
  const GOU_SPAWN = [[170, 170], [1230, 930], [1230, 170], [170, 930], [700, 140], [700, 960], [140, 550], [1260, 550]];
  const GOU_TSPAWN = [[[170, 200], [170, 900], [130, 550], [300, 550], [290, 250]], [[1230, 200], [1230, 900], [1270, 550], [1100, 550], [1110, 250]]]; // 组队：红队左边、蓝队右边
  // 4 个英雄：自己设计的外观（名字 / 样子都是原创），只差外观
  const GOU_HERO = {
    yan: { n: '炎炎', e: '🔥', c: '#ff5a36', c2: '#ffc23d', line: '火焰头冠的拳手' },
    teng: { n: '阿藤', e: '🌿', c: '#2fbf71', c2: '#d9f99d', line: '叶子兜帽的游侠' },
    tie: { n: '铁皮', e: '🤖', c: '#3b82f6', c2: '#67e8f9', line: '发光面罩机器人' },
    yue: { n: '月牙', e: '🌙', c: '#9b5cff', c2: '#fde68a', line: '尖帽月亮法师' },
  };
  const GOU_HK = Object.keys(GOU_HERO);
  const GOU_TC = ['#ff5d5d', '#4dabf7'], GOU_TN = ['🔴 红队', '🔵 蓝队'];
  const GOU_IT = { heal: { e: '❤️', n: '补血', c: '#ff6b6b' }, shield: { e: '🛡️', n: '护盾', c: '#74c0fc' }, speed: { e: '👟', n: '加速', c: '#ffd43b' }, reset: { e: '🔄', n: '冷却重置', c: '#b197fc' },
    ult: { e: '😋', n: '吞噬', c: '#ff922b', hook: 1 }, cleanse: { e: '✨', n: '净化', c: '#f783ac', hook: 1 } };
  const GOU_IK = ['heal', 'shield', 'speed', 'reset'], GOU_EK = ['ult', 'cleanse'];
  let gou = null;
  POS_T.add('gom'); // 位置排队只留最新那个
  (() => { const s = document.createElement('style'); s.textContent = `
#gouCv>canvas.gou3d{z-index:0}
#gouCv>canvas:not(.gou3d){z-index:1;pointer-events:none}
.gou-pad{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;justify-content:space-between;align-items:flex-end;padding:10px calc(12px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:none}
.gou-pad>*{pointer-events:auto}
.gou-joy{position:relative;width:136px;height:136px;border-radius:50%;background:radial-gradient(circle,rgba(20,30,45,.35) 55%,rgba(255,214,120,.18));border:2px solid rgba(255,214,120,.45);box-shadow:0 0 18px rgba(0,0,0,.35) inset;touch-action:none;box-sizing:border-box}
.gou-joy b{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff7dc,#d9b25f 70%,#8a6420);box-shadow:0 3px 10px rgba(0,0,0,.55),0 0 0 3px rgba(255,255,255,.25);pointer-events:none}
.gou-joy:not(.on) b{transition:transform .12s ease-out}
.gou-joy small{position:absolute;left:0;right:0;bottom:-16px;text-align:center;font-size:10px;font-weight:800;color:#fff;opacity:.6;pointer-events:none}
.gou-btns{position:relative;width:196px;height:186px;pointer-events:none}
.gou-b{pointer-events:auto;position:absolute;border:0;border-radius:50%;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;line-height:1;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:0 0 0 3px #e9c46a,0 0 0 6px rgba(20,16,10,.75),0 6px 16px rgba(0,0,0,.55),inset 0 -6px 12px rgba(0,0,0,.45),inset 0 4px 10px rgba(255,255,255,.25);overflow:hidden;padding:0}
.gou-b span{position:relative;z-index:1;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}
.gou-b small{position:relative;z-index:1;font-size:10px;font-weight:900;margin-top:3px;opacity:.95;text-shadow:0 1px 2px #000;white-space:nowrap}
.gou-b::after{content:'';position:absolute;inset:0;background:conic-gradient(rgba(0,0,0,.66) calc(var(--cd,0) * 1turn),transparent 0);pointer-events:none}
.gou-b.h{right:0;bottom:0;width:108px;height:108px;background:radial-gradient(circle at 40% 30%,#b48cff,#5a2bc4 70%,#2e1470);font-size:42px}
.gou-b.p{right:118px;bottom:4px;width:72px;height:72px;background:radial-gradient(circle at 40% 30%,#ffa45c,#d9480f 70%,#7a2306);font-size:30px}
.gou-b.f{right:14px;bottom:120px;width:66px;height:66px;background:radial-gradient(circle at 40% 30%,#6cc4ff,#1864ab 70%,#0b3460);font-size:26px}
.gou-b.c{right:112px;bottom:92px;width:58px;height:58px;background:radial-gradient(circle at 40% 30%,#ffc9e3,#d6336c 70%,#6b1033);font-size:24px}
.gou-b .cdn{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;color:#fff;text-shadow:0 2px 4px #000;font-style:normal}
.gou-b .cdn:empty{display:none}
.gou-b .ub{position:absolute;z-index:3;top:6px;right:10px;font-size:22px;display:none}
.gou-b.h.ult{box-shadow:0 0 0 3px #ffd8a8,0 0 0 7px #ff922b,0 0 24px #ff922b,inset 0 -6px 12px rgba(0,0,0,.45)}
.gou-b.h.ult .ub{display:block}
.gou-b.on{transform:scale(.93);filter:brightness(1.25)}
.gou-b.h.on,.gou-b.f.on{box-shadow:0 0 0 3px #fff3b0,0 0 0 7px #ffd43b,0 0 22px #ffd43b,inset 0 -6px 12px rgba(0,0,0,.45)}
.gou-pick{position:absolute;left:0;right:0;bottom:0;z-index:3;padding:12px 10px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(180deg,transparent,rgba(8,10,18,.82) 22%,rgba(8,10,18,.95));color:#fff;text-align:center}
.gou-pt{font-size:20px;font-weight:900;letter-spacing:2px;text-shadow:0 2px 6px #000}
.gou-pt b{display:inline-block;min-width:32px;margin-left:6px;padding:0 6px;border-radius:8px;background:#e9c46a;color:#1d1405;font-size:18px}
.gou-map{display:inline-block;margin:6px 4px 0;padding:3px 12px;border-radius:99px;font-weight:900;font-size:13px;background:rgba(255,255,255,.14)}
.gou-team{display:inline-block;margin:6px 4px 0;padding:3px 12px;border-radius:99px;font-weight:900;font-size:13px;background:var(--tc);color:#fff;box-shadow:0 0 12px var(--tc)}
.gou-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:10px}
.gou-card{position:relative;border:0;border-radius:14px;padding:8px 3px 7px;color:#fff;font:inherit;background:linear-gradient(170deg,var(--hc) 0%,rgba(20,20,30,.9) 75%);box-shadow:0 0 0 2px rgba(255,255,255,.18),0 4px 10px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;gap:3px;min-height:118px}
.gou-card i{font-style:normal;font-size:30px;width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,var(--hc2),var(--hc));box-shadow:0 0 0 2px #e9c46a,0 3px 8px rgba(0,0,0,.5)}
.gou-card b{font-size:15px;font-weight:900;text-shadow:0 1px 3px #000}
.gou-card small{font-size:10px;line-height:1.25;opacity:.85}
.gou-card .who{display:flex;gap:2px;flex-wrap:wrap;justify-content:center;min-height:18px}
.gou-card .who em{font-style:normal;font-size:10px;font-weight:900;padding:1px 5px;border-radius:99px;background:rgba(0,0,0,.45)}
.gou-card.on{box-shadow:0 0 0 3px #ffd43b,0 0 18px var(--hc),0 4px 10px rgba(0,0,0,.5);transform:translateY(-4px)}
.gou-ph{margin:8px 0 0;font-size:12px;opacity:.8}
@media (orientation:landscape) and (max-height:560px){
.gou-pad{padding:6px calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left))}
.gou-joy{width:108px;height:108px}
.gou-joy b{width:44px;height:44px;margin:-22px 0 0 -22px}
.gou-joy small{bottom:-13px;font-size:9px}
.gou-btns{width:164px;height:150px}
.gou-b small{font-size:8px;margin-top:2px}
.gou-b.h{width:84px;height:84px;font-size:32px}
.gou-b.p{right:92px;bottom:2px;width:58px;height:58px;font-size:24px}
.gou-b.f{right:8px;bottom:94px;width:54px;height:54px;font-size:21px}
.gou-b.c{right:88px;bottom:72px;width:48px;height:48px;font-size:19px}
.gou-b .cdn{font-size:19px}
.gou-b .ub{top:3px;right:6px;font-size:17px}
.gou-pick{top:0;left:auto;width:min(440px,56%);display:flex;flex-direction:column;justify-content:center;padding:8px calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) 26px;background:linear-gradient(90deg,transparent,rgba(8,10,18,.86) 16%,rgba(8,10,18,.95))}
.gou-pt{font-size:17px}
.gou-cards{grid-template-columns:repeat(2,1fr);gap:6px;margin-top:6px}
.gou-card{display:grid;grid-template-columns:38px 1fr;column-gap:7px;align-items:center;justify-items:start;text-align:left;min-height:0;padding:6px 7px}
.gou-card i{grid-row:1/4;width:36px;height:36px;font-size:20px}
.gou-card b{font-size:13px}
.gou-card small{font-size:9px}
.gou-card.on{transform:translateY(-2px)}
.gou-ph{margin:5px 0 0;font-size:10px}
}
`; document.head.appendChild(s); })();

  const gouLand = (W, H) => W > H * 1.25 && H < 560; // 手机打横
  function gouSA() { // 刘海 / 圆角：画在画布上的 HUD 也要让开
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(d); const c = getComputedStyle(d), v = k => parseFloat(c[k]) || 0, r = { t: v('paddingTop'), r: v('paddingRight'), b: v('paddingBottom'), l: v('paddingLeft') }; d.remove(); return r;
  }
  const gouG = () => S && S.phase === 'play' && S.game === 'hook' && S.g;
  const gouEl = G => (G.ph === 'pick' ? -9 : fx.t('gouq:' + G.seed + ':' + (G.round || 1)) / 1000 - ((G.round || 1) > 1 ? GOU.CDN : GOU.CD1)); // 选英雄的时候不算倒数；每局重新倒数
  const gouIn = (G, id) => G.ids.includes(id) && !(G.dead || {})[id]; // 这一局还站着
  const gouBody = sp => ({ x: sp[0], y: sp[1], face: Math.atan2(GOU.H / 2 - sp[1], GOU.W / 2 - sp[0]), hp: GOU.HP, stun: 0, inv: GOU.INV, pcd: 0, fcd: 0, hcd: 0, ccd: 0, punch: 0, hitT: 0, pull: null, walk: 0, out: 0, sh: 0, shT: 0, spd: 0, cl: 0, clk: 0, ult: 0, eat: null, wind: null, rev: 0 });
  const gouOf = id => (!gou ? null : id === me.id ? gou.me : gou.bots[id] || gou.pos[id]);
  const gouSafe = t => !t || t.out || t.inv > 0 || t.i || t.eat || t.e; // 无敌 / 出局 / 被吞：打不到
  const gouFoe = (G, a, b) => a !== b && !(G.team && G.team[a] != null && G.team[a] === G.team[b]); // 组队：同队不是敌人
  const gouHash = id => [...String(id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7);
  const gouHero = (G, id) => (GOU_HERO[(G.hero || {})[id]] ? G.hero[id] : GOU_HK[Math.abs(gouHash(id)) % GOU_HK.length]);
  const gouBush = (x, y) => GM.bush.findIndex(([bx, by, br]) => Math.hypot(x - bx, y - by) < br - 4); // 站在哪个草丛（-1 = 没有）
  function gouSeen(G, viewer, id) { // viewer 看不看得到 id：敌人躲在草丛、没出手、离你超过 110 → 看不到
    if (id === viewer || !G.ids.includes(viewer) || !gouFoe(G, viewer, id)) return true;
    const p = gouOf(id); if (!p) return false; const bi = gouBush(p.x, p.y); if (bi < 0 || p.rev > 0 || p.v) return true;
    const v = gouOf(viewer); return !!v && !v.out && (gouBush(v.x, v.y) === bi || Math.hypot(v.x - p.x, v.y - p.y) < GOU.SEE);
  }
  function gouStop() { if (!gou) return; cancelAnimationFrame(gou.raf); window.removeEventListener('keydown', gou.kd); window.removeEventListener('keyup', gou.ku); window.removeEventListener('pointerup', gou.pu); window.removeEventListener('pointercancel', gou.pu); if (gou.r3) { try { gou.r3.renderer.dispose(); gou.r3.renderer.domElement.remove(); } catch {} } gou = null; }
  function gouSpawnOf(g, id, i) {
    if (g.team && g.team[id] != null) { const t = g.team[id], k = g.ids.filter(o => g.team[o] === t).indexOf(id), L = GOU_TSPAWN[t]; return L[Math.max(0, k) % L.length]; }
    return GOU_SPAWN[(i + g.seed + (g.round || 1)) % GOU_SPAWN.length];
  }
  function gouSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (gou && gou.key === key) return gou; gouStop();
    GM = GOU_MAPS[g.map] || GOU_MAPS.plaza;
    gou = { key, seed: g.seed, round: 0, canvas: document.createElement('canvas'), me: gouBody([700, 550]), pos: {}, bots: {}, hooks: [], keys: {}, joy: null, aim: null, hitQ: 0, flashQ: 0, last: performance.now(), sent: 0, fx: [], shk: 0, red: 0, cam: null, ended: 0, hud: 0, taken: {}, itT: GOU.IT_FIRST, egT: GOU.EG_FIRST, pickSent: 0, allAt: 0 };
    gouNewRound(g);
    const KEYS = { w: 1, a: 1, s: 1, d: 1, arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1 };
    gou.kd = e => { const k = (e.key || '').toLowerCase(); if (KEYS[k]) { gou.keys[k] = 1; if (k.startsWith('arrow')) e.preventDefault(); } if (e.repeat) return; if (k === 'j') gou.hitQ = 1; if (k === 'u') gouCleanse(); if (k === 'l' || k === 'shift') gouAimStart('key', null, 'f'); if (k === 'k' || k === ' ') { e.preventDefault(); gouAimStart('key', null, 'h'); } };
    gou.ku = e => { const k = (e.key || '').toLowerCase(); delete gou.keys[k]; const A = gou.aim; if (A && A.src === 'key' && (((k === 'k' || k === ' ') && A.k === 'h') || ((k === 'l' || k === 'shift') && A.k === 'f'))) gouFire(); };
    // 重画时按钮会被换掉：手指放开一律在 window 收，才不会钩子一直转 / 摇杆一直推
    gou.pu = e => { if (!gou) return; if (gou.aim && gou.aim.pid === e.pointerId) gouFire(); if (gou.joyPid === e.pointerId) { gou.joy = null; gou.joyPid = null; const j = $('#gouJoy'), kn = $('#gouKnob'); if (j) j.classList.remove('on'); if (kn) kn.style.transform = ''; } };
    window.addEventListener('keydown', gou.kd); window.addEventListener('keyup', gou.ku); window.addEventListener('pointerup', gou.pu); window.addEventListener('pointercancel', gou.pu);
    const loop = () => { if (!gou || gou.key !== key) return; gouFrame(); gou.raf = requestAnimationFrame(loop); }; gou.raf = requestAnimationFrame(loop);
    cmLoad3().then(ok => { if (gou && gou.key === key) { if (ok) gou3Init(); else gou.no3d = 1; } }); // 3D 慢慢载，载好之前先画 2D
    return gou;
  }
  function gouNewRound(g) { // 每局开始：大家回出生点、满血、技能好、钩子 / 道具清掉
    gou.round = g.round || 1; gou.hooks = []; gou.taken = {}; gou.aim = null; gou.hitQ = gou.flashQ = 0; gou.ended = 0; gou.itT = GOU.IT_FIRST; gou.egT = GOU.EG_FIRST; gou.stop = 0;
    const i0 = Math.max(0, g.ids.indexOf(me.id)); gou.me = gouBody(gouSpawnOf(g, me.id, i0));
    g.ids.forEach((id, i) => {
      if (id === me.id) return; const sp = gouSpawnOf(g, id, i);
      if (isBot(id) && role === 'host') { gou.bots[id] = { ...gouBody(sp), think: 0, tgt: null, wob: 0, sent: 0 }; gou.pos[id] = gou.bots[id]; }
      else gou.pos[id] = gouBody(sp);
    });
  }
  const gouCan = b => !b.out && !(b.stun > 0) && !b.pull && !b.eat && b.hp > 0;
  function gouLive() { const G = gouG(); if (!G || !gou || G.ph !== 'play' || !gouIn(G, me.id) || gou.round !== G.round) return false; const el = gouEl(G); return el >= 0 && el < GOU.R_TIME; }
  function gouCollide(b) {
    b.x = clamp(b.x, GOU.R, GOU.W - GOU.R); b.y = clamp(b.y, GOU.R, GOU.H - GOU.R);
    for (const [rx, ry, rr] of GM.rocks) { let dx = b.x - rx, dy = b.y - ry, d = Math.hypot(dx, dy); const min = rr + GOU.R; if (d < min) { if (d < 0.01) { dx = 1; dy = 0; d = 1; } b.x = rx + dx / d * min; b.y = ry + dy / d * min; } }
  }
  const gouWall = (x, y) => x < 0 || y < 0 || x > GOU.W || y > GOU.H || GM.rocks.some(([rx, ry, rr]) => Math.hypot(x - rx, y - ry) < rr);
  function gouPullStep(b, dt) { // 被拉：钩子拉 = 一直追着出手的人（他闪现，你就被拉更远）；被打 = 往后退一小步
    const P = b.pull; P.t += dt;
    if (P.by) {
      const o = gouOf(P.by); if (!o || o.out || P.t > 1.6) { b.pull = null; return; }
      const a = Math.atan2(b.y - o.y, b.x - o.x), dd = GOU.R * 2 + 10, tx = o.x + Math.cos(a) * dd, ty = o.y + Math.sin(a) * dd, d = Math.hypot(tx - b.x, ty - b.y), st = GOU.H_BACK * dt;
      if (d <= st + 1) { b.x = tx; b.y = ty; b.pull = null; } else { b.x += (tx - b.x) / d * st; b.y += (ty - b.y) / d * st; }
    } else { const k = Math.min(1, P.t / P.d), e = 1 - (1 - k) * (1 - k); b.x = P.fx + (P.tx - P.fx) * e; b.y = P.fy + (P.ty - P.fy) * e; if (k >= 1) b.pull = null; }
    gouCollide(b);
  }
  function gouSpit(b, stun) { const o = gouOf(b.eat && b.eat.by); b.eat = null; if (o) { const a = +o.face || 0; b.x = o.x + Math.cos(a) * 64; b.y = o.y + Math.sin(a) * 64; gouCollide(b); } b.stun = stun || 0; b.inv = 0.3; }
  function gouTick(b, dt) { // 冷却、晕、被拉、被吞、道具时间
    b.pcd = Math.max(0, b.pcd - dt); b.fcd = Math.max(0, b.fcd - dt); b.hcd = Math.max(0, b.hcd - dt); b.ccd = Math.max(0, (b.ccd || 0) - dt); b.stun = Math.max(0, b.stun - dt); b.inv = Math.max(0, b.inv - dt); b.punch = Math.max(0, b.punch - dt); b.hitT = Math.max(0, b.hitT - dt);
    b.spd = Math.max(0, (b.spd || 0) - dt); b.shT = Math.max(0, (b.shT || 0) - dt); if (b.shT <= 0) b.sh = 0; b.cl = Math.max(0, (b.cl || 0) - dt); b.rev = Math.max(0, (b.rev || 0) - dt);
    if (b.eat) { const E = b.eat, o = gouOf(E.by), N = Math.round(GOU.EAT_T / GOU.EAT_TICK), bite = () => { E.n = (E.n || 0) + 1; b.hp = Math.max(0, b.hp - GOU.EAT_DMG); b.lastBy = E.by; b.hitT = 0.12; }; E.t -= dt; E.k += dt; if (o) { b.x = o.x; b.y = o.y; } while (E.k >= GOU.EAT_TICK && (E.n || 0) < N) { E.k -= GOU.EAT_TICK; bite(); } if (E.t <= 0) while ((E.n || 0) < N) bite(); if (E.t <= 0 || !o || o.out) gouSpit(b, 0.5); } // 吞满 2.4 秒 = 一定扣 6 下
    if (b.pull) gouPullStep(b, dt);
  }
  const gouPull = (b, tx, ty, d) => { b.pull = { fx: b.x, fy: b.y, tx, ty, t: 0, d }; };
  function gouHurt(b, m) { // 被打的人（自己 / 房主替电脑）自己扣血、被拉、晕、被吞；护盾 / 净化先挡
    if (gouSafe(b) || b.hp <= 0) return false;
    const hk = m.k === 'h' || m.k === 'u';
    if (hk && b.cl > 0) { b.cl = 0; b.hitT = 0.15; return 'block'; } // ✨ 净化：挡掉一个钩子
    if (b.sh > 0) {
      if (hk) { b.sh = 0; b.shT = 0; b.hitT = 0.15; return 'block'; } // 🛡️ 护盾挡掉整个钩子（不扣、不拉、不晕）
      const a = Math.min(b.sh, m.d); b.sh -= a; if (b.sh <= 0) { b.sh = 0; b.shT = 0; }
      m = { ...m, d: m.d - a }; if (m.d <= 0) { gouPull(b, b.x + m.x * 0.5, b.y + m.y * 0.5, 0.1); b.hitT = 0.15; return 'block'; }
    }
    b.lastBy = m.by; b.hitT = 0.22; b.rev = GOU.REV;
    if (m.k === 'u') { b.eat = { by: m.by, t: GOU.EAT_T, k: 0 }; b.pull = null; b.stun = 0; return true; } // 😋 被吞
    b.hp = Math.max(0, b.hp - m.d);
    if (m.k === 'h') { const o = gouOf(m.by); b.pull = { by: m.by, t: 0 }; b.stun = GOU.H_STUN + Math.min(1, (o ? Math.hypot(o.x - b.x, o.y - b.y) : 300) / GOU.H_BACK); }
    else gouPull(b, b.x + m.x, b.y + m.y, 0.12);
    return true;
  }
  function gouPop(x, y, txt, c, big) { gou.fx.push({ k: 'txt', x, y, txt, c: c || '#fff', big: big ? 1 : 0, t: 0 }); }
  function gouNow(m) { bcast(m); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 打中 / 射钩子 / 闪现 / 捡道具：不排队，马上送出去
  function gouHitSend(to, by, k, d, x, y) { const m = { t: 'gox', to, by, k, d, x: Math.round(x), y: Math.round(y) }; gouOnHit(m); gouNow(m); }
  function gouOnHit(m) {
    const now = performance.now(), hk = m.k === 'h' || m.k === 'u';
    if (m.to === me.id) {
      const r = gouHurt(gou.me, m);
      if (r === 'block') { sfx.pop(); fx.vib(30); gou.fx.push({ k: 'ring', x: gou.me.x, y: gou.me.y, c: '#74c0fc', t: 0 }); gouPop(gou.me.x, gou.me.y - 40, '🛡️ 挡住', '#74c0fc', 1); }
      else if (r) { sfx.hit(); fx.vib(hk ? [60, 40, 90] : 50); gou.shk = hk ? 0.3 : 0.18; gou.red = 0.3; gou.stop = hk ? GOU.STOP_H : GOU.STOP_P; gou.fx.push({ k: 'spark', x: gou.me.x, y: gou.me.y, big: hk ? 1 : 0, t: 0 }); if (hk) { gou.aim = null; gou.me.wind = null; } gouPop(gou.me.x, gou.me.y - 40, m.k === 'u' ? '😋 被吞了！' : m.k === 'h' ? '💫 被勾到 -' + m.d : '-' + m.d, '#ff6b6b', hk); }
    } else if (gou.bots[m.to]) { const b = gou.bots[m.to], r = gouHurt(b, m); if (r === 'block') gouPop(b.x, b.y - 40, '🛡️', '#74c0fc'); else if (r) gouPop(b.x, b.y - 40, m.k === 'u' ? '😋' : '-' + m.d, '#ffd43b'); }
    else { const p = gou.pos[m.to]; if (p) {
      if (hk && (p.sh || p.cl)) { if (p.cl) p.cl = 0; else p.sh = 0; p.ign = now + 200; gou.fx.push({ k: 'ring', x: p.x, y: p.y, c: '#74c0fc', t: 0 }); gouPop(p.x, p.y - 40, '🛡️ 挡住', '#74c0fc', m.by === me.id); } // 他有护盾 / 净化：不猜他被拉
      else if (m.k === 'u') { p.e = m.by; p.eT = now + 700; p.ign = now + GOU.EAT_T * 1000; gouPop(p.x, p.y - 40, '😋 吞掉了！', '#ff922b', m.by === me.id); }
      else { p.hitT = 0.22; p.hp = Math.max(0, (p.hp != null ? p.hp : GOU.HP) - m.d); p.hpHold = now + 450; if (m.k === 'h') { p.pull = { by: m.by, t: 0 }; p.s = 1; const o = gouOf(m.by); p.ign = now + (o ? Math.hypot(o.x - p.x, o.y - p.y) / GOU.H_BACK : 0.3) * 1000 + 260; } else { gouPull(p, p.x + m.x, p.y + m.y, 0.12); p.ign = now + 260; } gouPop(p.x, p.y - 40, m.k === 'h' ? '🪝 勾到！-' + m.d : '-' + m.d, m.by === me.id ? '#ffd43b' : '#fff', m.k === 'h' && m.by === me.id); }
    } }
    if (hk) { const h = gou.hooks.find(h => h.by === m.by && h.st === 'out'); if (h) { h.st = 'back'; h.tgt = m.k === 'h' ? m.to : null; } if (m.by === me.id) { sfx.boom(); fx.vib([30, 20, 60]); gou.shk = 0.26; gou.stop = GOU.STOP_H; const t = gouOf(m.to); if (t) gou.fx.push({ k: 'spark', x: t.x, y: t.y, big: 1, t: 0 }); } }
    else if (m.by === me.id) { sfx.hit(); fx.vib(35); }
  }
  // ── 技能（自己手机马上算）──
  function gouPunch(b, id, G) {
    b.pcd = GOU.P_CD; b.punch = 0.18; b.rev = GOU.REV;
    const foes = G.ids.filter(o => gouFoe(G, id, o) && gouIn(G, o)).map(o => [o, gouOf(o)]).filter(([, t]) => t && !t.out);
    const near = foes.map(([o, t]) => [o, t, Math.hypot(t.x - b.x, t.y - b.y)]).filter(x => x[2] < GOU.P_RANGE + GOU.R + 34 && !gouSafe(x[1])).sort((x, y) => x[2] - y[2])[0];
    if (near) { b.face = Math.atan2(near[1].y - b.y, near[1].x - b.x); const step = Math.min(GOU.P_LUNGE, Math.max(0, near[2] - GOU.R * 2)); b.x += Math.cos(b.face) * step; b.y += Math.sin(b.face) * step; gouCollide(b); } // 自动对准最近的敌人（不要太难），往他冲一小步
    let n = 0;
    for (const [o, t] of foes) { if (gouSafe(t)) continue; const dx = t.x - b.x, dy = t.y - b.y, d = Math.hypot(dx, dy); if (d > GOU.P_RANGE + GOU.R) continue; const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - b.face), Math.cos(Math.atan2(dy, dx) - b.face))); if (d > GOU.R * 1.5 && da > GOU.P_ARC / 2) continue; const k = GOU.P_KB / (d || 1), combo = t.stun > 0 || t.s; gouHitSend(o, id, 'p', GOU.P_DMG + (combo ? GOU.P_COMBO : 0), dx * k, dy * k); gou.fx.push({ k: 'spark', x: t.x, y: t.y, big: combo ? 1 : 0, t: 0 }); if (combo) gouPop(t.x, t.y - 62, '🔥 连招', '#ff922b', 1); n++; }
    gou.fx.push({ k: 'swing', x: b.x, y: b.y, a: b.face, t: 0 });
    if (id === me.id) { if (!n) sfx.whoosh(); else { gou.stop = GOU.STOP_P; gou.shk = Math.max(gou.shk, 0.16); } }
    return n;
  }
  function gouBlink(b, id, a) {
    const fx0 = b.x, fy0 = b.y; b.fcd = GOU.F_CD; b.x += Math.cos(a) * GOU.F_DIST; b.y += Math.sin(a) * GOU.F_DIST; b.face = a; gouCollide(b); b.rev = GOU.REV;
    gou.fx.push({ k: 'blink', x: fx0, y: fy0, x2: b.x, y2: b.y, t: 0 });
    gouNow({ t: 'gob', id, x: Math.round(b.x), y: Math.round(b.y), fx: Math.round(fx0), fy: Math.round(fy0) });
    if (id === me.id) { sfx.whoosh(); fx.vib(20); }
  }
  function gouShoot(b, id, a) {
    b.face = a; b.rev = GOU.REV;
    gou.hooks.push({ by: id, ox: b.x, oy: b.y, x: b.x, y: b.y, a, d: 0, st: 'out', mine: true, tgt: null, u: b.ult ? 1 : 0 });
    gouNow({ t: 'gof', id, x: Math.round(b.x), y: Math.round(b.y), a: +a.toFixed(3), u: b.ult ? 1 : 0 });
    if (id === me.id) { sfx.whoosh(); fx.vib(25); }
  }
  const gouWind = (b, a) => { b.hcd = GOU.H_CD; b.wind = { a, t: GOU.H_WIND }; b.face = a; }; // 放手：先前摇，时间到才射出
  function gouWindStep(b, id, dt) { if (!b.wind) return; if (!gouCan(b)) { b.wind = null; return; } b.wind.t -= dt; if (b.wind.t <= 0) { const a = b.wind.a; b.wind = null; gouShoot(b, id, a); } }
  function gouCleanse(b, id) { // ✨ 净化：解晕 / 解拉 / 从肚子出来，3 秒内挡一个钩子
    b = b || (gou && gou.me); id = id || me.id; if (!b || b.out || !b.clk) return false; if (b.ccd > 0) { if (id === me.id) sfx.err(); return false; }
    if (id === me.id && !gouLive()) return false;
    b.ccd = GOU.CL_CD; b.cl = GOU.CL_T; b.stun = 0; b.pull = null; if (b.eat) gouSpit(b, 0);
    gou.fx.push({ k: 'ring', x: b.x, y: b.y, c: '#f783ac', t: 0 }); gouPop(b.x, b.y - 52, '✨ 净化', '#f783ac', id === me.id);
    gouNow({ t: 'goc', id, x: Math.round(b.x), y: Math.round(b.y) }); if (id === me.id) { sfx.unlock(); fx.vib(30); }
    return true;
  }
  // ── 道具：房主放、谁走过去谁捡（自己马上有效果）；边缘的要勾到才拿 ──
  function gouBuff(b, ty) { if (ty === 'heal') b.hp = Math.min(GOU.HP, b.hp + GOU.HEAL); else if (ty === 'shield') { b.sh = GOU.SHIELD; b.shT = GOU.SHIELD_T; } else if (ty === 'speed') b.spd = GOU.SPD_T; else if (ty === 'reset') { b.hcd = 0; b.pcd = 0; b.fcd = 0; } else if (ty === 'ult') b.ult = 1; else if (ty === 'cleanse') { b.clk = 1; b.ccd = 0; } }
  const gouItemGone = i => save(st => { const g = st.g; if (!g || st.game !== 'hook' || !g.items) return false; const n = g.items.length; g.items = g.items.filter(x => x.i !== i); if (g.items.length === n) return false; });
  function gouTake(b, id, it) {
    gou.taken[it.i] = 1; gouBuff(b, it.ty); const I = GOU_IT[it.ty];
    gou.fx.push({ k: 'ring', x: it.x, y: it.y, c: I.c, t: 0 }); gouPop(b.x, b.y - 58, I.e + ' ' + I.n, I.c, id === me.id);
    if (id === me.id) { sfx.chip(); fx.vib(30); }
    gouNow({ t: 'goi', id, i: it.i, ty: it.ty });
    if (role === 'host') gouItemGone(it.i);
  }
  function gouItems(G, b, id) { for (const it of G.items || []) if (!gou.taken[it.i] && GOU_IT[it.ty] && !GOU_IT[it.ty].hook && Math.hypot(it.x - b.x, it.y - b.y) < GOU.R + GOU.IT_R) gouTake(b, id, it); }
  function gouSpawnItem(G, edge) {
    const alive = G.ids.filter(id => gouIn(G, id)).map(gouOf).filter(Boolean);
    for (let k = 0; k < 30; k++) {
      let x, y;
      if (edge) { const s = Math.floor(Math.random() * 4), u = Math.random(); [x, y] = s === 0 ? [50, 90 + u * (GOU.H - 180)] : s === 1 ? [GOU.W - 50, 90 + u * (GOU.H - 180)] : s === 2 ? [90 + u * (GOU.W - 180), 50] : [90 + u * (GOU.W - 180), GOU.H - 50]; }
      else { x = 120 + Math.random() * (GOU.W - 240); y = 120 + Math.random() * (GOU.H - 240); }
      if (GM.rocks.some(([rx, ry, rr]) => Math.hypot(x - rx, y - ry) < rr + 50) || alive.some(p => Math.hypot(p.x - x, p.y - y) < 140) || (G.items || []).some(it => Math.hypot(it.x - x, it.y - y) < 200)) continue;
      const ty = edge ? GOU_EK[Math.floor(Math.random() * GOU_EK.length)] : GOU_IK[Math.floor(Math.random() * GOU_IK.length)];
      save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.ph !== 'play' || g.seed !== G.seed || g.round !== G.round) return false; g.items = g.items || []; if (g.items.filter(it => !!GOU_IT[it.ty].hook === !!edge).length >= (edge ? GOU.EG_MAX : GOU.IT_MAX)) return false; g.itN = (g.itN || 0) + 1; g.items.push({ i: g.itN, ty, x: Math.round(x), y: Math.round(y) }); });
      return;
    }
  }
  // 给按钮 / 键盘 / 测试叫的
  function gouAimStart(src, pid, k) {
    k = k || 'h'; if (!gouLive() || gou.aim) return false; const m = gou.me;
    const cd = k === 'f' ? m.fcd : m.hcd; if (!gouCan(m) || cd > 0 || (k === 'h' && m.wind)) { if (cd > 0) sfx.err(); return false; }
    const j = gou.joy, a0 = k === 'f' && j && Math.hypot(j.x, j.y) > 0.3 ? Math.atan2(j.y, j.x) : m.face;
    gou.aim = { k, a: a0, drag: 0, src: src || 'test', pid }; sfx.tap(); return true;
  }
  function gouAimDrag(a) { if (gou && gou.aim) { gou.aim.a = a; gou.aim.drag = 1; } }
  function gouFire() {
    if (!gou || !gou.aim) return false; const A = gou.aim; gou.aim = null; if (!gouLive()) return false; const m = gou.me;
    if (A.k === 'f') { if (!gouCan(m) || m.fcd > 0) return false; gouBlink(m, me.id, A.a); return true; }
    if (!gouCan(m) || m.hcd > 0 || m.wind) return false; gouWind(m, A.a); sfx.tap(); return true;
  }
  function gouPickHero(k) { if (!GOU_HERO[k]) return; sfx.tap(); save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.ph !== 'pick') return false; g.hero = g.hero || {}; g.hero[me.id] = k; g.picked = g.picked || {}; g.picked[me.id] = 1; }); }
  const gouMsg = (id, b, aim) => { const ha = aim && aim.k === 'h' ? aim.a : b.wind ? b.wind.a : null; return { t: 'gom', id, x: Math.round(b.x), y: Math.round(b.y), f: +(+b.face || 0).toFixed(2), h: Math.round(b.hp), s: b.stun > 0 ? 1 : 0, i: b.inv > 0 ? 1 : 0, p: b.punch > 0 ? 1 : 0, ...(b.sh > 0 ? { sh: 1 } : {}), ...(b.spd > 0 ? { sp: 1 } : {}), ...(b.cl > 0 ? { c: 1 } : {}), ...(b.rev > 0 ? { v: 1 } : {}), ...(b.eat ? { e: b.eat.by } : {}), ...(b.ult ? { u: 1 } : {}), ...(ha != null ? { a: +ha.toFixed(2) } : {}) }; };
  function gouNet(p, m) { // 别人的位置：记下「要去哪里」和速度，画的时候顺顺地追过去
    const now = performance.now(), dtn = Math.min(0.4, Math.max(0.02, (now - (p.nt || now - 60)) / 1000));
    if (p.tx != null && Math.hypot(m.x - p.tx, m.y - p.ty) < 400) { p.nvx = (m.x - p.tx) / dtn; p.nvy = (m.y - p.ty) / dtn; } else { p.nvx = p.nvy = 0; if (!p.pull) { p.x = m.x; p.y = m.y; } }
    p.tx = m.x; p.ty = m.y; p.nt = now;
  }
  function gouSmooth(dt, now) {
    for (const [id, p] of Object.entries(gou.pos)) {
      if (id === me.id || gou.bots[id]) continue;
      p.hitT = Math.max(0, (p.hitT || 0) - dt); p.punch = Math.max(0, (p.punch || 0) - dt);
      if (p.pull) { gouPullStep(p, dt); continue; }
      if (p.tx == null || now < (p.ign || 0)) continue;
      const age = Math.min(0.1, (now - p.nt) / 1000), gx = p.tx + (p.nvx || 0) * age, gy = p.ty + (p.nvy || 0) * age, k = Math.min(1, dt * 20); p.x += (gx - p.x) * k; p.y += (gy - p.y) * k;
    }
  }
  function gouDie(b, id, G) { // 倒下：这一局出局（不复活），下一局再来
    const by = b.lastBy, ox = b.x, oy = b.y, rd = G.round;
    gou.fx.push({ k: 'ko', x: ox, y: oy, t: 0 }); gouPop(ox, oy - 50, '💥 KO', '#ff6b6b', 1);
    if (id === me.id) { sfx.die(); fx.vib(300); gou.aim = null; gou.shk = 0.4; } else sfx.boom();
    b.out = 1; b.hp = 0; b.pull = null; b.eat = null; b.wind = null;
    gouNow({ t: 'gob', id, x: Math.round(ox), y: Math.round(oy), fx: Math.round(ox), fy: Math.round(oy), ko: 1, out: 1 });
    save(st => { const g = st.g; if (!g || g.ph !== 'play' || g.round !== rd || !gouIn(g, id)) return false; g.dead = { ...(g.dead || {}), [id]: 1 }; if (by && by !== id && g.ids.includes(by)) g.ko[by] = (g.ko[by] || 0) + 1; gouRoundEnd(st); });
  }
  const gouKey = (g, id) => (g.team ? String(g.team[id]) : id);
  function gouRoundEnd(st, force, hp) { // 这局完了没？完了 → 赢的人 / 队 +1，先到 3 的赢整场；不然下一局
    const g = st.g; if (g.ph !== 'play') return false; const live = g.ids.filter(id => gouIn(g, id));
    const keys = [...new Set(live.map(id => gouKey(g, id)))];
    if (!force && keys.length > 1) return;
    let wk = keys.length === 1 ? keys[0] : null;
    if (force && keys.length > 1) { const tot = {}; live.forEach(id => (tot[gouKey(g, id)] = (tot[gouKey(g, id)] || 0) + Math.max(0, (hp || {})[id] != null ? hp[id] : GOU.HP))); const srt = keys.slice().sort((a, b) => tot[b] - tot[a]); wk = tot[srt[0]] > tot[srt[1]] ? srt[0] : null; } // 时间到：比剩下的血
    g.wins = g.wins || {}; if (wk != null) g.wins[wk] = (g.wins[wk] || 0) + 1; g.rw = wk;
    if ((wk != null && g.wins[wk] >= GOU.WIN) || g.round >= 9) return gouOver(st);
    g.round++; g.dead = {}; g.items = [];
  }
  function gouOver(st) {
    const g = st.g; g.ph = 'over'; const W = k => (g.wins || {})[k] || 0;
    const byKo = a => a.slice().sort((x, y) => W(gouKey(g, y)) - W(gouKey(g, x)) || (g.ko[y] || 0) - (g.ko[x] || 0));
    if (g.team) {
      const side = [0, 1].map(t => g.ids.filter(id => g.team[id] === t)), w0 = W('0'), w1 = W('1'), wt = w0 !== w1 ? (w0 > w1 ? 0 : 1) : -1;
      g.winT = wt; g.rank = wt < 0 ? byKo(g.ids) : [...byKo(side[wt]), ...byKo(side[1 - wt])]; g.win = wt < 0 ? null : g.rank[0];
      if (wt >= 0) awardTeam(st, side[wt]);
      return;
    }
    const rk = byKo(g.ids); g.rank = rk; g.win = rk[0] || null; award(st, rk);
  }
  function gouHooks(G, dt) {
    for (const h of gou.hooks) {
      const o = gouOf(h.by); if (!o || o.out) { h.dead = 1; continue; }
      if (h.st === 'out') {
        h.d += GOU.H_SPD * dt; h.x = h.ox + Math.cos(h.a) * h.d; h.y = h.oy + Math.sin(h.a) * h.d;
        if (h.d >= GOU.H_RANGE || gouWall(h.x, h.y)) { h.st = 'back'; continue; }
        if (!h.mine) continue; // 出手的人（电脑是房主）判定勾到什么
        const it = (G.items || []).find(it => !gou.taken[it.i] && GOU_IT[it.ty] && GOU_IT[it.ty].hook && Math.hypot(it.x - h.x, it.y - h.y) < GOU.IT_R + GOU.H_HIT);
        if (it) { gouTake(o, h.by, it); h.st = 'back'; continue; } // 勾到边缘的道具
        for (const id of G.ids) { // 同队的直接穿过去
          if (!gouFoe(G, h.by, id) || !gouIn(G, id)) continue; const t = gouOf(id); if (gouSafe(t)) continue;
          if (Math.hypot(t.x - h.x, t.y - h.y) < GOU.R + GOU.H_HIT) { const a = Math.atan2(t.y - o.y, t.x - o.x), dd = GOU.R * 2 + 10; if (o.ult) { o.ult = 0; gouHitSend(id, h.by, 'u', 0, o.x, o.y); } else gouHitSend(id, h.by, 'h', GOU.H_DMG, o.x + Math.cos(a) * dd, o.y + Math.sin(a) * dd); break; }
        }
      } else {
        const t = h.tgt && gouOf(h.tgt);
        if (t && t.pull) { h.x = t.x; h.y = t.y; if (Math.hypot(o.x - h.x, o.y - h.y) < GOU.R * 3) h.dead = 1; continue; }
        const dx = o.x - h.x, dy = o.y - h.y, d = Math.hypot(dx, dy), st = GOU.H_BACK * dt; if (d <= st + GOU.R) h.dead = 1; else { h.x += dx / d * st; h.y += dy / d * st; }
      }
    }
    gou.hooks = gou.hooks.filter(h => !h.dead);
  }
  function gouBots(G, dt, now) {
    for (const [id, b] of Object.entries(gou.bots)) {
      if (!gouIn(G, id) || b.out) continue;
      gouTick(b, dt); gouWindStep(b, id, dt); const can = gouCan(b), sp = GOU.SPD * GOU.BOT_SPD * (b.spd > 0 ? GOU.SPD_K : 1);
      if ((b.stun > 0.4 || b.pull || b.eat) && b.clk && b.ccd <= 0 && Math.random() < 0.05) gouCleanse(b, id);
      b.think -= dt;
      if (b.think <= 0) { b.think = 0.25 + Math.random() * 0.3; const live = G.ids.filter(o => gouFoe(G, id, o) && gouIn(G, o) && gouSeen(G, id, o)).map(o => [o, gouOf(o)]).filter(([, p]) => p && !p.out && !p.eat && !p.e).sort((x, y) => Math.hypot(x[1].x - b.x, x[1].y - b.y) - Math.hypot(y[1].x - b.x, y[1].y - b.y)); b.tgt = live[0] ? live[0][0] : null; b.wob = (Math.random() - 0.5) * 1.4; if (!b.tgt && (!b.wp || Math.hypot(b.wp[0] - b.x, b.wp[1] - b.y) < 60)) b.wp = [200 + Math.random() * (GOU.W - 400), 180 + Math.random() * (GOU.H - 360)]; } // 看不到人：随便走走去找
      const t = b.tgt && gouOf(b.tgt), its = (G.items || []).filter(x => !gou.taken[x.i] && GOU_IT[x.ty]), it = its.filter(x => !GOU_IT[x.ty].hook).map(x => [x, Math.hypot(x.x - b.x, x.y - b.y)]).sort((x, y) => x[1] - y[1])[0];
      const eg = its.filter(x => GOU_IT[x.ty].hook).map(x => [x, Math.hypot(x.x - b.x, x.y - b.y)]).filter(x => x[1] < GOU.H_RANGE * 0.9)[0], td = t && !t.out ? Math.hypot(t.x - b.x, t.y - b.y) : 9e9;
      if (can && it && it[1] < 260 && (b.hp < 70 || it[1] < 140)) { const a = Math.atan2(it[0].y - b.y, it[0].x - b.x); b.x += Math.cos(a) * sp * dt; b.y += Math.sin(a) * sp * dt; b.face = a; b.walk += dt; } // 附近有道具先去捡
      else if (can && eg && td > 260 && b.hcd <= 0 && !b.wind && Math.random() < 0.03) gouWind(b, Math.atan2(eg[0].y - b.y, eg[0].x - b.x)); // 去勾边缘的道具
      else if (can && t && !t.out) {
        const dx = t.x - b.x, dy = t.y - b.y, a = Math.atan2(dy, dx);
        if (td > 64) { const mv = a + b.wob * 0.5; b.x += Math.cos(mv) * sp * dt; b.y += Math.sin(mv) * sp * dt; b.face = mv; b.walk += dt; }
        if (td < GOU.P_RANGE + GOU.R && b.pcd <= 0 && Math.random() < 0.1) gouPunch(b, id, G);
        else if (td > 150 && td < GOU.H_RANGE * 0.85 && b.hcd <= 0 && !b.wind && Math.random() < 0.012) gouWind(b, a + (Math.random() - 0.5) * 0.4);
        if (b.hp < 35 && td < 120 && b.fcd <= 0 && Math.random() < 0.03) gouBlink(b, id, a + Math.PI + (Math.random() - 0.5));
      }
      else if (can && b.wp) { const a = Math.atan2(b.wp[1] - b.y, b.wp[0] - b.x); b.x += Math.cos(a) * sp * 0.8 * dt; b.y += Math.sin(a) * sp * 0.8 * dt; b.face = a; b.walk += dt; }
      gouCollide(b); if (can) gouItems(G, b, id);
      if (b.hp <= 0) gouDie(b, id, G);
      if (now - (b.sent || 0) > GOU.SEND) { b.sent = now; bcast(gouMsg(id, b, null)); }
    }
  }
  function gouPickTick(G, now) { // 选英雄：倒数，大家选好（或时间到）房主就开打
    const el = fx.t('goupk:' + G.seed) / 1000, e = $('#gouPickT'); if (e) e.textContent = Math.max(0, Math.ceil(GOU.PICK_T - el));
    if (role !== 'host' || now - gou.pickSent < 1500) return;
    const all = G.ids.filter(id => !isBot(id)).every(id => (G.picked || {})[id]); if (all && !gou.allAt) gou.allAt = now;
    if ((all && now - gou.allAt > 700) || el >= GOU.PICK_T) { gou.pickSent = now; save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.ph !== 'pick' || g.seed !== G.seed) return false; g.ph = 'play'; g.t0 = Date.now(); }); }
  }
  function gouFrame() {
    const G = gouG(); if (!G || !gou) return;
    const now = performance.now(), dt = Math.min(0.05, (now - gou.last) / 1000); gou.last = now; // 慢手机（< 20 帧）才会变慢动作
    if (G.ph === 'pick') { gouPickTick(G, now); gouDraw(G, -9, dt); return; }
    if (G.ph === 'play' && gou.round !== G.round) gouNewRound(G); // 新的一局
    if (gou.stop > 0) { gou.stop -= dt; gouDraw(G, gouEl(G), 0); return; } // 打中那一下停 0.06–0.09 秒
    const el = gouEl(G), run = el >= 0 && el < GOU.R_TIME && G.ph === 'play', m = gou.me, alive = gouIn(G, me.id) && !m.out;
    gouSmooth(dt, now); gou.shk = Math.max(0, gou.shk - dt); gou.red = Math.max(0, gou.red - dt);
    if (alive) {
      let dx = 0, dy = 0, mag = 0;
      if (run) {
        gouTick(m, dt); gouWindStep(m, me.id, dt);
        const kd = gou.keys; dx = (kd.d || kd.arrowright ? 1 : 0) - (kd.a || kd.arrowleft ? 1 : 0); dy = (kd.s || kd.arrowdown ? 1 : 0) - (kd.w || kd.arrowup ? 1 : 0);
        if (gou.joy) { dx = gou.joy.x; dy = gou.joy.y; }
        mag = Math.hypot(dx, dy); if (mag > 1) { dx /= mag; dy /= mag; mag = 1; }
        const can = gouCan(m);
        if (can && mag > 0.15) { const sp = GOU.SPD * (gou.aim || m.wind ? GOU.AIM_SPD : 1) * (m.spd > 0 ? GOU.SPD_K : 1) * Math.min(1, mag * 1.25); m.x += dx / Math.max(mag, 1e-6) * sp * dt; m.y += dy / Math.max(mag, 1e-6) * sp * dt; if (!m.wind) m.face = Math.atan2(dy, dx); m.walk += dt; }
        gouCollide(m); if (can) gouItems(G, m, me.id);
        if (gou.aim) { if (!can) gou.aim = null; else if (!gou.aim.drag) gou.aim.a += GOU.H_SPIN * dt; }
        if (gou.hitQ) { gou.hitQ = 0; if (can && m.pcd <= 0) gouPunch(m, me.id, G); }
        if (gou.flashQ) { gou.flashQ = 0; if (can && m.fcd <= 0) gouBlink(m, me.id, mag > 0.15 ? Math.atan2(dy, dx) : m.face); else if (m.fcd > 0) sfx.err(); }
        if (m.hp <= 0) gouDie(m, me.id, G);
      } else { gou.aim = null; gou.hitQ = gou.flashQ = 0; m.wind = null; }
      if (now - gou.sent > GOU.SEND) { gou.sent = now; bcast(gouMsg(me.id, m, gou.aim)); }
    }
    gouHooks(G, dt);
    if (role === 'host' && G.ph === 'play') {
      if (run) {
        gouBots(G, dt, now);
        if (!G.pure) { // ⚔️ 纯对决：不长道具
          gou.itT -= dt; if (gou.itT <= 0) { gou.itT = GOU.IT_EVERY; gouSpawnItem(G, 0); }
          gou.egT -= dt; if (gou.egT <= 0) { gou.egT = GOU.EG_EVERY; gouSpawnItem(G, 1); }
        }
      }
      if (el >= GOU.R_TIME && gou.ended !== G.round) { gou.ended = G.round; const hp = {}; G.ids.forEach(id => { const p = gouOf(id); if (p) hp[id] = p.hp; }); const rd = G.round; save(st => { if (!st.g || st.g.ph !== 'play' || st.g.round !== rd) return false; gouRoundEnd(st, 1, hp); }); }
    }
    gouDraw(G, el, dt);
    if (now - gou.hud > 60) { gou.hud = now; const set = (sel, v) => { const e = $(sel); if (e) e.style.setProperty('--cd', v.toFixed(3)); };
      set('#gouP', m.pcd / GOU.P_CD); set('#gouF', m.fcd / GOU.F_CD); set('#gouH', m.hcd / GOU.H_CD); set('#gouC', (m.ccd || 0) / GOU.CL_CD);
      for (const [sel, v] of [['#gouP', m.pcd], ['#gouF', m.fcd], ['#gouH', m.hcd], ['#gouC', m.ccd || 0]]) { const e = $(sel + ' .cdn'); if (e) e.textContent = v > 0.05 ? (v < 1 ? v.toFixed(1) : Math.ceil(v)) : ''; }
      const hb = $('#gouH'); if (hb) { hb.classList.toggle('on', !!(gou.aim && gou.aim.k === 'h') || !!m.wind); hb.classList.toggle('ult', !!m.ult); }
      const fb = $('#gouF'); if (fb) fb.classList.toggle('on', !!(gou.aim && gou.aim.k === 'f'));
      const cb = $('#gouC'); if (cb) cb.style.display = m.clk && !m.out ? '' : 'none'; }
  }
  // ── 画：3D（three.js）或 2D；名字 / 血条 / 字 / 火花 / HUD 一律画在上面那层 2D ──
  const gouRingCol = (G, id) => (id === me.id ? '#ffd43b' : G.team && G.team[id] != null ? GOU_TC[G.team[id]] : '#ff5d5d');
  const gouVis = (G, id, p) => p && !p.out && !p.eat && !p.e && gouIn(G, id) && gouSeen(G, me.id, id); // 画面上要不要画他
  function gouCamTarget(G, W, H) {
    const m = gou.me, iAmIn = gouIn(G, me.id) && !m.out;
    if (iAmIn) return [m.x, m.y + (H > W ? 100 : 30)];
    const ps = G.ids.filter(id => gouIn(G, id)).map(gouOf).filter(p => p && !p.out);
    return ps.length ? [ps.reduce((s, p) => s + p.x, 0) / ps.length, ps.reduce((s, p) => s + p.y, 0) / ps.length] : [GOU.W / 2, GOU.H / 2];
  }
  function gouDraw(G, el, dt) {
    const cv = gou.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr) || !gou.sa) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gou.sa = gouSA(); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let P, ku;
    if (gou.r3 && el > 1 && dt > 0) { gou.ema = (gou.ema || 0.016) * 0.97 + dt * 0.03; if (gou.ema > 0.055) gou3Off(); } // 太卡（< 18 帧）就换回 2D：不延迟比好看重要
    if (gou.r3) { const r = gou3Draw(G, dt); ctx.clearRect(0, 0, W, H); if (!r) return; P = r.P; ku = r.ku; }
    else { const r = gou2Draw(ctx, G, dt, W, H); P = r.P; ku = r.ku; }
    if (G.ph === 'pick') return;
    gouOverlay(ctx, G, el, dt, W, H, P, ku);
  }
  function gou2Draw(ctx, G, dt, W, H) { // 2D（3D 还没载好 / 载不到 / 太卡）
    const R = GOU.R, m = gou.me, iAmIn = gouIn(G, me.id) && !m.out;
    const sc = clamp(Math.min(W, H) / 640, 0.4, 1.3), vw = W / sc, vh = H / sc;
    const [fx0, fy0] = gouCamTarget(G, W, H), lim = (c, v, w, m) => (v >= w + 2 * m ? w / 2 : clamp(c, v / 2 - m, w - v / 2 + m)), land = gouLand(W, H);
    const tx = lim(fx0, vw, GOU.W, land ? vw * 0.3 : 60), ty = lim(fy0, vh, GOU.H, 60); // 横屏：左右可以多看出去一点，人才不会跑到按钮下面
    if (!gou.cam) gou.cam = { x: tx, y: ty }; gou.cam.x += (tx - gou.cam.x) * Math.min(1, dt * 10); gou.cam.y += (ty - gou.cam.y) * Math.min(1, dt * 10);
    const sh = gou.shk > 0 ? gou.shk * 40 : 0, shx = (Math.random() - 0.5) * sh, shy = (Math.random() - 0.5) * sh;
    const X = x => W / 2 + (x - gou.cam.x) * sc + shx, Y = y => H / 2 + (y - gou.cam.y) * sc + shy, P = (x, y, h) => ({ x: X(x), y: Y(y) - (h || 0) * sc * 0.5, z: 0 });
    ctx.fillStyle = '#0d1b14'; ctx.fillRect(0, 0, W, H);
    if (G.ph === 'pick') { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b2a44'); g.addColorStop(1, '#0a0f18'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.font = '72px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(GOU_HERO[gouHero(G, me.id)].e, gouLand(W, H) ? W * 0.25 : W / 2, gouLand(W, H) ? H * 0.45 : H * 0.28); return { P, ku: sc }; }
    const th = GM.th; ctx.fillStyle = th.s[0]; ctx.fillRect(X(0), Y(0), GOU.W * sc, GOU.H * sc);
    ctx.fillStyle = th.s[1]; for (let gx = 0; gx < GOU.W; gx += 100) for (let gy = 0; gy < GOU.H; gy += 100) if (((gx + gy) / 100) % 2 === 0) ctx.fillRect(X(gx), Y(gy), 100 * sc + 0.5, 100 * sc + 0.5);
    ctx.strokeStyle = '#a0723f'; ctx.lineWidth = 10 * sc; ctx.strokeRect(X(0) - 5 * sc, Y(0) - 5 * sc, (GOU.W + 10) * sc, (GOU.H + 10) * sc);
    for (const [rx, ry, rr] of GM.rocks) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(X(rx + 6), Y(ry + 10), rr * sc, rr * sc * 0.9, 0, 0, 7); ctx.fill(); const gr = ctx.createRadialGradient(X(rx - rr * 0.35), Y(ry - rr * 0.4), 4, X(rx), Y(ry), rr * sc); gr.addColorStop(0, '#b7c0c9'); gr.addColorStop(1, '#5b6570'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X(rx), Y(ry), rr * sc, 0, 7); ctx.fill(); }
    const t = performance.now();
    for (const it of G.items || []) { if (gou.taken[it.i] || !GOU_IT[it.ty]) continue; const b = Math.sin(t / 300 + it.i) * 3; ctx.fillStyle = 'rgba(255,240,180,.9)'; ctx.beginPath(); ctx.arc(X(it.x), Y(it.y) + b, 18 * sc + 4, 0, 7); ctx.fill(); ctx.strokeStyle = GOU_IT[it.ty].c; ctx.lineWidth = 3; ctx.stroke(); ctx.font = `${Math.round(20 * sc + 6)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(GOU_IT[it.ty].e, X(it.x), Y(it.y) + b); }
    const myA = gou.aim || (m.wind && { k: 'h', a: m.wind.a });
    if (myA && iAmIn) { const a = myA.a, L = myA.k === 'f' ? GOU.F_DIST : GOU.H_RANGE; ctx.save(); ctx.setLineDash([10 * sc, 8 * sc]); ctx.strokeStyle = myA.k === 'f' ? 'rgba(116,192,252,.9)' : 'rgba(255,212,59,.85)'; ctx.lineWidth = 4 * sc; ctx.beginPath(); ctx.moveTo(X(m.x), Y(m.y)); ctx.lineTo(X(m.x + Math.cos(a) * L), Y(m.y + Math.sin(a) * L)); ctx.stroke(); ctx.restore(); }
    for (const id of G.ids) { if (id === me.id) continue; const p = gouOf(id); if (!gouVis(G, id, p) || p.a == null) continue; ctx.strokeStyle = gouFoe(G, me.id, id) ? 'rgba(255,107,107,.35)' : 'rgba(116,192,252,.3)'; ctx.lineWidth = 2 * sc; ctx.beginPath(); ctx.moveTo(X(p.x), Y(p.y)); ctx.lineTo(X(p.x + Math.cos(p.a) * GOU.H_RANGE), Y(p.y + Math.sin(p.a) * GOU.H_RANGE)); ctx.stroke(); }
    for (const h of gou.hooks) { const o = gouOf(h.by); if (!o) continue; ctx.strokeStyle = '#d6dde3'; ctx.lineWidth = 4 * sc; ctx.setLineDash([7 * sc, 5 * sc]); ctx.beginPath(); ctx.moveTo(X(o.x), Y(o.y)); ctx.lineTo(X(h.x), Y(h.y)); ctx.stroke(); ctx.setLineDash([]); ctx.save(); ctx.translate(X(h.x), Y(h.y)); ctx.rotate(h.a); ctx.strokeStyle = h.u ? '#ff922b' : '#ffd43b'; ctx.lineWidth = 5 * sc; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 12 * sc, -1.9, 1.9); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8 * sc, 0); ctx.lineTo(12 * sc, 0); ctx.stroke(); ctx.restore(); }
    for (const id of G.ids) {
      const p = gouOf(id); if (!gouVis(G, id, p)) continue;
      const x = X(p.x), y = Y(p.y), r = R * sc, f = +p.face || 0, inv = p.inv > 0 || p.i, punch = p.punch > 0 || p.p, H0 = GOU_HERO[gouHero(G, id)];
      ctx.globalAlpha = inv ? 0.55 + 0.35 * Math.sin(t / 60) : 1;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 3 * sc, y + r * 0.8, r, r * 0.45, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = gouRingCol(G, id); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + r * 0.7, r * 1.25, r * 0.55, 0, 0, 7); ctx.stroke();
      if (punch) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, (GOU.P_RANGE + R) * sc, f - GOU.P_ARC / 2, f + GOU.P_ARC / 2); ctx.closePath(); ctx.fill(); }
      const bob = Math.sin((p.walk || 0) * 14) * 2 * sc;
      ctx.fillStyle = p.hitT > 0 ? '#fff' : H0.c; ctx.beginPath(); ctx.arc(x, y + bob, r, 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.stroke();
      ctx.font = `${Math.round(r * 1.1)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(H0.e, x, y + bob);
      ctx.fillStyle = '#ffe3c2'; const ha = punch ? r * 1.9 : r * 1.05; ctx.beginPath(); ctx.arc(x + Math.cos(f - 0.35) * ha, y + bob + Math.sin(f - 0.35) * ha, r * 0.32, 0, 7); ctx.fill();
      if (p.sh > 0) { ctx.strokeStyle = 'rgba(116,192,252,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    const mb = iAmIn ? gouBush(m.x, m.y) : -1; // 草丛画在人上面；自己躲的那个变淡
    GM.bush.forEach(([bx, by, br], i) => { ctx.globalAlpha = i === mb ? 0.35 : 0.88; ctx.fillStyle = '#2b7a3a'; for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; ctx.beginPath(); ctx.arc(X(bx + Math.cos(a) * br * 0.45), Y(by + Math.sin(a) * br * 0.45), br * 0.55 * sc, 0, 7); ctx.fill(); } ctx.fillStyle = '#3f9a4c'; ctx.beginPath(); ctx.arc(X(bx), Y(by), br * 0.6 * sc, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
    return { P, ku: sc };
  }
  function gouScore(G) { // 比分：组队「🔴 1 : 2 🔵」；各打各的「名字 2 · 名字 1」
    const W = k => (G.wins || {})[k] || 0;
    if (G.team) return `🔴 ${W('0')} : ${W('1')} 🔵`;
    return G.ids.slice().sort((a, b) => W(b) - W(a)).slice(0, 4).map(id => `${id === me.id ? '我' : pname(id).slice(0, 4)} ${W(id)}`).join(' · ');
  }
  const gouRwName = G => (G.rw == null ? '平手' : G.team ? GOU_TN[+G.rw] + ' 赢' : (G.rw === me.id ? '你' : pname(G.rw)) + ' 赢');
  function gouOverlay(ctx, G, el, dt, W, H, P, ku) {
    const t = performance.now(), m = gou.me, iAmIn = gouIn(G, me.id) && !m.out, R = GOU.R;
    // 名字 + 血条 + 晕 + 道具图示
    for (const id of G.ids) {
      const p = gouOf(id); if (!gouVis(G, id, p)) continue;
      const q = P(p.x, p.y, 86); if (q.z > 1) continue; const mine = id === me.id, stun = p.stun > 0 || (!mine && !gou.bots[id] && p.s);
      const hp = Math.max(0, p.hp != null ? p.hp : GOU.HP), bw = 58, by = q.y - 8;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.roundRect(q.x - bw / 2 - 2, by - 2, bw + 4, 10, 4); ctx.fill();
      ctx.fillStyle = mine ? '#51cf66' : gouFoe(G, me.id, id) ? '#ff6b6b' : '#4dabf7'; ctx.fillRect(q.x - bw / 2, by, bw * hp / GOU.HP, 6);
      if (p.sh > 0) { ctx.fillStyle = '#a5d8ff'; ctx.fillRect(q.x - bw / 2, by + 6, bw * Math.min(1, (p.sh || GOU.SHIELD) / GOU.SHIELD), 2); }
      ctx.font = '800 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)';
      const eats = G.ids.some(o => { const q2 = gouOf(o); return q2 && ((q2.eat && q2.eat.by === id) || q2.e === id); });
      const nm = (mine ? '我' : pname(id).slice(0, 5)) + (p.sh > 0 ? ' 🛡️' : '') + ((p.spd > 0 || p.sp) ? ' 👟' : '') + ((p.cl > 0 || p.c) ? ' ✨' : '') + ((p.ult || p.u) ? ' 😋' : '') + (eats ? ' 🍽️' : '') + (mine && gouBush(p.x, p.y) >= 0 ? ' 🌿躲着' : '');
      ctx.strokeText(nm, q.x, by - 3); ctx.fillStyle = mine ? '#ffd43b' : G.team && G.team[id] != null ? GOU_TC[G.team[id]] : '#fff'; ctx.fillText(nm, q.x, by - 3);
      if (stun) { const s = P(p.x, p.y, 96); ctx.font = '18px sans-serif'; ctx.textBaseline = 'middle'; for (let i = 0; i < 3; i++) { const aa = t / 220 + i * 2.1; ctx.fillText('💫', s.x + Math.cos(aa) * 20, s.y + 14 + Math.sin(aa) * 7); } }
    }
    for (const it of G.items || []) { if (gou.taken[it.i] || !GOU_IT[it.ty] || !GOU_IT[it.ty].hook) continue; const q = P(it.x, it.y, 70); ctx.font = '900 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; const s = `🪝 勾我 · ${GOU_IT[it.ty].n}`; ctx.strokeText(s, q.x, q.y); ctx.fillStyle = GOU_IT[it.ty].c; ctx.fillText(s, q.x, q.y); }
    // 特效
    for (const e of gou.fx) {
      e.t += dt; ctx.globalAlpha = 1;
      if (e.k === 'txt') { const q = P(e.x, e.y + 40, 70); ctx.globalAlpha = Math.max(0, 1 - e.t / 0.9); ctx.font = `900 ${e.big ? 26 : 18}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(e.txt, q.x, q.y - e.t * 50); ctx.fillStyle = e.c; ctx.fillText(e.txt, q.x, q.y - e.t * 50); }
      else if (e.k === 'swing') { const c = P(e.x, e.y, 20), d = P(e.x + Math.cos(e.a) * 60, e.y + Math.sin(e.a) * 60, 20), a = Math.atan2(d.y - c.y, d.x - c.x); ctx.globalAlpha = Math.max(0, 1 - e.t / 0.2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c.x, c.y, (GOU.P_RANGE + R - 8) * ku, a - GOU.P_ARC / 2, a + GOU.P_ARC / 2); ctx.stroke(); }
      else if (e.k === 'blink') { const k = Math.max(0, 1 - e.t / 0.4), a = P(e.x, e.y, 25), b = P(e.x2, e.y2, 25); ctx.globalAlpha = k * 0.75; ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 12 * k + 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.beginPath(); ctx.arc(a.x, a.y, R * ku * (1 + e.t * 2.5), 0, 7); ctx.stroke(); }
      else if (e.k === 'spark') { const q = P(e.x, e.y, 36), k = Math.max(0, 1 - e.t / 0.25), rr = (e.big ? 38 : 24) * ku * (0.6 + e.t * 4); ctx.globalAlpha = k; ctx.fillStyle = e.big ? '#ffd43b' : '#fff'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r2 = i % 2 ? rr * 0.4 : rr; ctx.lineTo(q.x + Math.cos(a) * r2, q.y + Math.sin(a) * r2); } ctx.fill(); }
      else if (e.k === 'ko') { const q = P(e.x, e.y, 10); ctx.globalAlpha = Math.max(0, 1 - e.t / 0.6); ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(q.x, q.y, (20 + e.t * 200) * ku, 0, 7); ctx.stroke(); }
      else if (e.k === 'ring') { const q = P(e.x, e.y, 20); ctx.globalAlpha = Math.max(0, 1 - e.t / 0.5); ctx.strokeStyle = e.c; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(q.x, q.y, (24 + e.t * 120) * ku, 0, 7); ctx.stroke(); }
    }
    ctx.globalAlpha = 1; gou.fx = gou.fx.filter(e => e.t < (e.k === 'txt' ? 0.9 : e.k === 'ko' ? 0.6 : e.k === 'spark' ? 0.25 : e.k === 'ring' ? 0.5 : 0.4));
    if (gou.red > 0) { ctx.fillStyle = `rgba(255,40,40,${Math.min(0.3, gou.red)})`; ctx.fillRect(0, 0, W, H); }
    if (m.eat && iAmIn) { ctx.fillStyle = 'rgba(80,20,0,.55)'; ctx.fillRect(0, 0, W, H); ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd8a8'; ctx.fillText('😋 你被吞了！' + (m.clk && m.ccd <= 0 ? ' 快按 ✨ 净化' : ''), W / 2, H * 0.3); }
    // HUD：左上自己的英雄 + 血 + 道具；右上这局时间；上面中间比分。刘海（safe-area）让开；横屏时倒数 / 比分放在摇杆跟按钮中间那条
    const sa = gou.sa || { t: 0, r: 0, b: 0, l: 0 }, land = gouLand(W, H), X0 = sa.l, Y0 = sa.t, cL = sa.l + 140, cR = W - sa.r - 180, cx = land ? (cL + cR) / 2 : W / 2, cw = land ? Math.max(220, Math.min(330, cR - cL - 10)) : 330;
    const myH = GOU_HERO[gouHero(G, me.id)], bx = gou.boxes = []; // bx：画了哪些 HUD 框（测试拿来检查按钮有没有盖住）
    if (G.ids.includes(me.id)) {
      bx.push({ n: 'hero', x: X0 + 6, y: Y0 + 6, w: 176, h: 40 });
      ctx.save(); ctx.translate(X0, Y0);
      ctx.fillStyle = 'rgba(10,12,20,.72)'; ctx.beginPath(); ctx.roundRect(6, 6, 176, 40, 20); ctx.fill(); ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = myH.c; ctx.beginPath(); ctx.arc(26, 26, 16, 0, 7); ctx.fill(); ctx.strokeStyle = '#e9c46a'; ctx.stroke(); ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(myH.e, 26, 27);
      const hp = Math.max(0, m.hp); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(48, 24, 124, 9); ctx.fillStyle = hp > 50 ? '#51cf66' : hp > 25 ? '#ffd43b' : '#ff6b6b'; ctx.fillRect(48, 24, 124 * hp / GOU.HP, 9); if (m.sh > 0) { ctx.fillStyle = '#a5d8ff'; ctx.fillRect(48, 33, 124 * m.sh / GOU.SHIELD, 3); }
      ctx.font = '900 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#fff'; ctx.fillText(`${myH.n}${m.sh > 0 ? ' 🛡️' : ''}${m.spd > 0 ? ' 👟' + Math.ceil(m.spd) : ''}${m.ult ? ' 😋' : ''}${m.cl > 0 ? ' ✨' : ''}`, 48, 20);
      ctx.restore();
    }
    const left = Math.max(0, Math.ceil(GOU.R_TIME - Math.max(0, el))); ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.font = '900 18px sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; const ts = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; bx.push({ n: 'time', x: W - 10 - sa.r - ctx.measureText(ts).width, y: 10 + Y0, w: ctx.measureText(ts).width, h: 20 }); ctx.strokeText(ts, W - 10 - sa.r, 10 + Y0); ctx.fillStyle = left <= 10 ? '#ff6b6b' : '#fff'; ctx.fillText(ts, W - 10 - sa.r, 10 + Y0);
    { const s = `第 ${G.round || 1} 局 · ${gouScore(G)}`; ctx.textAlign = 'center'; ctx.font = '900 13px sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.65)'; const sy = land ? 14 + Y0 : 52 + Y0, sx = land ? Math.max(X0 + 200 + ctx.measureText(s).width / 2, W / 2) : W / 2; bx.push({ n: 'score', x: sx - ctx.measureText(s).width / 2, y: sy, w: ctx.measureText(s).width, h: 14 }); ctx.strokeText(s, sx, sy); ctx.fillStyle = '#ffe8a3'; ctx.fillText(s, sx, sy); }
    ctx.font = '800 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const ow = W - X0 - sa.r - 16, oy = land ? 52 + Y0 : 72 + Y0;
    G.ids.filter(id => id !== me.id).forEach((id, i) => { const x = X0 + 8 + (i % 3) * (ow / 3), y = oy + Math.floor(i / 3) * 15; const s = `${GOU_HERO[gouHero(G, id)].e}${pname(id).slice(0, 4)} ${gouIn(G, id) ? '' : '💀'}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(s, x, y); ctx.fillStyle = G.team && G.team[id] != null ? GOU_TC[G.team[id]] : '#fff'; ctx.fillText(s, x, y); });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (el < 0 && G.ph === 'play') {
      const rd = G.round || 1, k = land ? 0.8 : 1, f = n => `900 ${Math.round(n * k)}px sans-serif`;
      if (rd > 1 && el < -3) { // 局跟局中间：上一局谁赢 + 比分
        const y0 = land ? H * 0.2 : H * 0.24, bh = 150 * k; bx.push({ n: 'roundScore', x: land ? cx - cw / 2 - 10 : W * 0.15, y: y0, w: land ? cw + 20 : W * 0.7, h: bh });
        ctx.fillStyle = 'rgba(0,0,0,.6)'; if (land) { ctx.beginPath(); ctx.roundRect(cx - cw / 2 - 10, y0, cw + 20, bh, 14); ctx.fill(); } else ctx.fillRect(0, y0, W, bh);
        ctx.font = f(30); ctx.fillStyle = '#ffd43b'; ctx.fillText(`第 ${rd - 1} 局：${gouRwName(G)}`, cx, y0 + 40 * k);
        ctx.font = f(22); ctx.fillStyle = '#fff'; ctx.fillText(gouScore(G), cx, y0 + 84 * k); ctx.font = `800 ${land ? 11 : 13}px sans-serif`; ctx.fillStyle = '#ffe8a3'; ctx.fillText(`先赢 ${GOU.WIN} 局的${G.team ? '队' : '人'}赢 · 大家满血重来`, cx, y0 + 120 * k);
      } else {
        const ny = land ? H * 0.27 : H * 0.36; ctx.font = f(land ? 72 : 84); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.5)'; bx.push({ n: 'count', x: cx - 30, y: ny - 34, w: 60, h: 68 }); ctx.strokeText(Math.ceil(-el), cx, ny); ctx.fillStyle = '#ffd43b'; ctx.fillText(Math.ceil(-el), cx, ny);
        ctx.font = `800 ${land ? 12 : 14}px sans-serif`;
        const tips = rd === 1 ? (G.pure ? [`⚔️ 纯对决 · 五局三胜`, G.team ? `你是 ${GOU_TN[G.team[me.id]] || '观众'}，同队打不到` : '最后站着的赢这局', '🪝 ⚡ 按住会转方向，放手才出', '没有道具、没有障碍，只靠走位'] : [`${GM.e} ${GM.n} · 五局三胜`, G.team ? `你是 ${GOU_TN[G.team[me.id]] || '观众'}，同队打不到` : '最后站着的赢这局', '🪝 ⚡ 按住会转方向，放手才出', '🌿 躲草丛敌人看不到你', '边缘的 😋 吞噬 ✨ 净化要用钩子勾']) : [`第 ${rd} 局 · ${gouScore(G)}`];
        const lh = land ? 18 : 22, ty0 = ny + (land ? 46 : 64); ctx.fillStyle = 'rgba(0,0,0,.55)'; bx.push({ n: 'tips', x: cx - cw / 2, y: ty0 - lh * 0.72, w: cw, h: tips.length * lh + 10 }); ctx.beginPath(); ctx.roundRect(cx - cw / 2, ty0 - lh * 0.72, cw, tips.length * lh + 10, 12); ctx.fill(); ctx.fillStyle = '#fff'; tips.forEach((s, i) => ctx.fillText(s, cx, ty0 + i * lh));
      }
    }
    if (G.ids.includes(me.id) && !iAmIn && G.ph === 'play' && el >= 0) { ctx.fillStyle = 'rgba(0,0,0,.5)'; if (land) { ctx.beginPath(); ctx.roundRect(cx - cw / 2, H * 0.22, cw, 44, 12); ctx.fill(); } else ctx.fillRect(0, H * 0.22, W, 44); ctx.fillStyle = '#fff'; ctx.font = '900 18px sans-serif'; ctx.fillText('💀 这局你倒下了，等下一局', cx, H * 0.22 + 22); }
    else if (iAmIn && m.stun > 0 && el >= 0) { ctx.fillStyle = '#ffd43b'; ctx.font = '900 16px sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText('💫 晕了！', cx, H * 0.17); ctx.fillText('💫 晕了！', cx, H * 0.17); }
  }
  // ── 3D 场景 ──
  function gouFloorCanvas() { // 场地的地板：草坪 / 沙地条纹 + 小路 + 中间圆场 + 出生圈 + 小花
    const c = document.createElement('canvas'), k = 1024 / GOU.W, th = GM.th; c.width = 1024; c.height = Math.round(GOU.H * k); const x = c.getContext('2d'); x.scale(k, k);
    for (let i = 0; i < GOU.W; i += 70) { x.fillStyle = th.s[(i / 70) % 2]; x.fillRect(i, 0, 70, GOU.H); }
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(25,40,20,.18)' : 'rgba(255,245,200,.13)'; x.fillRect(rnd() * GOU.W, rnd() * GOU.H, 3 + rnd() * 6, 2 + rnd() * 3); }
    x.strokeStyle = th.path; x.lineCap = 'round'; x.lineWidth = 50; x.globalAlpha = 0.8;
    for (const [px, py] of [[170, 170], [1230, 170], [170, 930], [1230, 930], [140, 550], [1260, 550]]) { x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo((px + 700) / 2 + (py - 550) * 0.25, (py + 550) / 2 - (px - 700) * 0.1, 700, 550); x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = th.plaza; x.beginPath(); x.arc(700, 550, 215, 0, 7); x.fill();
    x.strokeStyle = 'rgba(80,70,60,.55)'; x.lineWidth = 3; for (const r of [100, 158, 215]) { x.beginPath(); x.arc(700, 550, r, 0, 7); x.stroke(); }
    for (let i = 0; i < 28; i++) { const a = i * Math.PI * 2 / 28; x.beginPath(); x.moveTo(700 + Math.cos(a) * 100, 550 + Math.sin(a) * 100); x.lineTo(700 + Math.cos(a) * 215, 550 + Math.sin(a) * 215); x.stroke(); }
    x.strokeStyle = '#d9b25f'; x.lineWidth = 10; x.beginPath(); x.arc(700, 550, 96, 0, 7); x.stroke();
    for (const [px, py] of GOU_SPAWN) { x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.arc(px, py, 44, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,240,200,.45)'; x.lineWidth = 4; x.stroke(); }
    for (const [bx, by, br] of GM.bush) { x.fillStyle = 'rgba(20,60,25,.45)'; x.beginPath(); x.arc(bx, by, br + 8, 0, 7); x.fill(); }
    for (let i = 0; i < 260; i++) { const u = rnd() * GOU.W, v = rnd() * GOU.H; if (Math.hypot(u - 700, v - 550) < 240) continue; x.fillStyle = ['#fff7a8', '#ffffff', '#ffb3c7', '#c3b5ff'][i % 4]; x.beginPath(); x.arc(u, v, 3 + rnd() * 2.5, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 46; x.strokeRect(0, 0, GOU.W, GOU.H);
    return c;
  }
  function gou3Off() { if (!gou || !gou.r3) return; try { gou.r3.renderer.dispose(); gou.r3.renderer.domElement.remove(); } catch {} gou.r3 = null; gou.no3d = 1; gou.cam = null; fx.toast('手机有点卡，换成 2D 画面（比较顺）'); }
  function gou3Init() { // 起 3D 场地：地板、石头矮墙 + 火把、场外树林、会挡人的大石头、草丛
    if (!gou || gou.r3 || gou.no3d || !window.THREE) return;
    const T = THREE; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true }); } catch { gou.no3d = 1; return; }
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    const scene = new T.Scene(), sky = 0x14202e; scene.background = new T.Color(sky); scene.fog = new T.Fog(sky, 1500, 3400);
    const cam = new T.PerspectiveCamera(50, 1, 10, 7000);
    scene.add(new T.HemisphereLight(0xe3f2ff, 0x2f3d24, 0.95)); scene.add(new T.AmbientLight(0xffffff, 0.3));
    const sun = new T.DirectionalLight(0xfff0d0, 1.3); sun.position.set(-500, 1300, 800); scene.add(sun);
    const grad = new T.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, T.RedFormat); grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true; // 卡通三层光
    const W = GOU.W, H = GOU.H, L = c => new T.MeshLambertMaterial({ color: c });
    const outside = new T.Mesh(new T.PlaneGeometry(W + 3000, H + 3000), L(GM.th.out)); outside.rotation.x = -Math.PI / 2; outside.position.set(W / 2, -3, H / 2); scene.add(outside);
    const tex = new T.CanvasTexture(gouFloorCanvas()); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const floor = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial({ map: tex })); floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, H / 2); scene.add(floor);
    // 石头矮墙 + 柱子 + 四个角的火把
    const stone = new T.MeshLambertMaterial({ color: 0x8e8a80 }), cap = L(0xb3ada0), wallH = 30, th = 26;
    const box = (w, h, d, mat, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); scene.add(m); return m; };
    box(W + th * 2, wallH, th, stone, W / 2, wallH / 2, -th / 2); box(W + th * 2, wallH, th, stone, W / 2, wallH / 2, H + th / 2); box(th, wallH, H, stone, -th / 2, wallH / 2, H / 2); box(th, wallH, H, stone, W + th / 2, wallH / 2, H / 2);
    const flame = new T.MeshBasicMaterial({ color: 0xffb347 }), glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,200,90,1)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    const pls = [], pillar = (x, z, torch) => { pls.push([x, z]); if (torch) { const f = new T.Mesh(new T.ConeGeometry(8, 22, 8), flame); f.position.set(x, 84, z); scene.add(f); const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); gl.scale.set(90, 90, 1); gl.position.set(x, 86, z); scene.add(gl); } };
    for (let x = 0; x <= W; x += 350) { pillar(x, -th / 2, x === 0 || x >= W); pillar(x, H + th / 2, x === 0 || x >= W); }
    for (let z = 275; z < H; z += 275) { pillar(-th / 2, z); pillar(W + th / 2, z); }
    const inst = (geo, mat, list, f) => { const im = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D(); list.forEach((q, i) => { f(o, q); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); scene.add(im); return im; }; // 一样的东西一次画完（手机比较顺）
    inst(new T.BoxGeometry(44, 64, 44), stone, pls, (o, [x, z]) => o.position.set(x, 32, z)); inst(new T.BoxGeometry(52, 8, 52), cap, pls, (o, [x, z]) => o.position.set(x, 68, z));
    // 场外的树
    const trunk = L(0x6b4a2b), leafA = new T.MeshToonMaterial({ color: 0x2f8f46, gradientMap: grad }), leafB = new T.MeshToonMaterial({ color: 0x3fae55, gradientMap: grad });
    const coneA = new T.ConeGeometry(48, 90, 8), coneB = new T.ConeGeometry(36, 70, 8), trunkG = new T.CylinderGeometry(8, 11, 50, 6);
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const trees = []; for (let i = 0; i < 70; i++) { let x, z; do { x = -700 + rnd() * (W + 1400); z = -600 + rnd() * (H + 1200); } while (x > -110 && x < W + 110 && z > -110 && z < H + 110); trees.push([x, z, 0.8 + rnd() * 0.7]); }
    for (const [geo, mat, y] of [[trunkG, trunk, 25], [coneA, leafA, 85], [coneB, leafB, 135]]) inst(geo, mat, trees, (o, [x, z, k]) => { o.position.set(x, y * k, z); o.scale.setScalar(k); });
    // 大石头：有棱有角 + 顶上一点青苔；大颗的长出发光水晶
    const moss = new T.MeshToonMaterial({ color: 0x5b9e45, gradientMap: grad }), crystal = new T.MeshToonMaterial({ color: 0x7ee8fa, emissive: 0x1d6f84, gradientMap: grad }), rockM = new T.MeshToonMaterial({ color: GM.th.rock, gradientMap: grad });
    for (const [rx, ry, rr] of GM.rocks) {
      const geo = new T.IcosahedronGeometry(rr, 1), pa = geo.attributes.position;
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), f = 1 + 0.14 * Math.sin(x * 0.21 + y * 0.37 + z * 0.53 + rx + ry); pa.setXYZ(i, x * f, y * f * 0.78, z * f); }
      geo.computeVertexNormals();
      const rock = new T.Mesh(geo, rockM); rock.position.set(rx, rr * 0.5, ry); scene.add(rock);
      const mo = new T.Mesh(new T.SphereGeometry(rr * 0.7, 12, 6, 0, Math.PI * 2, 0, Math.PI / 3.2), moss); mo.position.set(rx - rr * 0.1, rr * 0.5 + rr * 0.45, ry - rr * 0.05); mo.scale.y = 0.6; scene.add(mo);
      if (rr > 60) for (let i = 0; i < 5; i++) { const c = new T.Mesh(new T.ConeGeometry(7, 34 + i * 6, 5), crystal); const a = i * 1.3; c.position.set(rx + Math.cos(a) * 14, rr * 1.1 + 10, ry + Math.sin(a) * 14); c.rotation.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); scene.add(c); }
    }
    // 草丛：一团一团的叶子；自己躲进去那团会变透明
    const bushG = new T.IcosahedronGeometry(1, 1), bushes = GM.bush.map(([bx, by, br], i) => {
      const mat = new T.MeshToonMaterial({ color: i % 2 ? 0x2f8f3f : 0x37a048, gradientMap: grad, transparent: true, opacity: 1 }), grp = new T.Group();
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + i, d = k ? br * 0.5 : 0, r0 = br * (k ? 0.5 : 0.62), m = new T.Mesh(bushG, mat); m.position.set(bx + Math.cos(a) * d, r0 * 0.55, by + Math.sin(a) * d); m.scale.set(r0, r0 * 0.75, r0); grp.add(m); }
      scene.add(grp); return { grp, mat };
    });
    // 瞄准线（自己的黄色 / 闪现蓝色 + 别人的淡色）
    const dash = (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 16, 40); return c; })();
    const stripGeo = new T.PlaneGeometry(14, 1); stripGeo.rotateX(-Math.PI / 2); stripGeo.translate(0, 0, 0.5);
    const mkStrip = col => { const t = new T.CanvasTexture(dash); t.wrapT = T.RepeatWrapping; t.repeat.set(1, GOU.H_RANGE / 36); const mm = new T.Mesh(stripGeo, new T.MeshBasicMaterial({ color: col, map: t, transparent: true, opacity: 0.9, depthWrite: false })); mm.scale.z = GOU.H_RANGE; mm.visible = false; mm.renderOrder = 2; scene.add(mm); return mm; };
    renderer.domElement.className = 'gou3d';
    gou.r3 = { renderer, scene, cam, grad, pl: {}, hk: [], it: {}, aims: [], bushes, myAim: mkStrip(0xffd43b), mkStrip, W: 0, H: 0, T, glowTex };
    const cv = $('#gouCv'); if (cv) cv.insertBefore(renderer.domElement, cv.firstChild);
  }
  function gou3Hero(hk) { // 一个英雄：卡通材质的小人，身体 / 头 / 手脚分开才可以动；每个英雄有自己的头饰
    const T = THREE, r3 = gou.r3, H0 = GOU_HERO[hk], g = new T.Group(), mats = [];
    const M = c => { const m = new T.MeshToonMaterial({ color: c, gradientMap: r3.grad }); mats.push(m); return m; };
    const add = (geo, mat, x, y, z, par) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); (par || g).add(m); return m; };
    const main = M(H0.c), dark = M(new T.Color(H0.c).multiplyScalar(0.5)), skin = M(0xf5cba7), acc = M(H0.c2), boot = M(0x3a2e28), black = new T.MeshBasicMaterial({ color: 0x161616 }), white = new T.MeshBasicMaterial({ color: 0xffffff });
    const rig = new T.Group(); g.add(rig);
    const legs = [-7, 7].map(s => { const p = new T.Group(); p.position.set(s, 20, 0); rig.add(p); add(new T.CapsuleGeometry(5.5, 9, 4, 8), dark, 0, -8, 0, p); add(new T.SphereGeometry(6.5, 10, 8), boot, 0, -14, 2.5, p); return p; });
    const robot = hk === 'tie';
    if (robot) { add(new T.BoxGeometry(28, 30, 20), main, 0, 36, 0, rig); add(new T.BoxGeometry(18, 14, 2), acc, 0, 40, 10.5, rig); }
    else add(new T.CapsuleGeometry(13, 14, 6, 14), main, 0, 34, 0, rig);
    const belt = add(new T.TorusGeometry(13.4, 2.4, 6, 18), acc, 0, 24, 0, rig); belt.rotation.x = Math.PI / 2;
    const head = new T.Group(); head.position.set(0, 64, 0); rig.add(head);
    if (robot) { add(new T.BoxGeometry(26, 22, 24), main, 0, 0, 0, head); add(new T.BoxGeometry(21, 7, 2), new T.MeshBasicMaterial({ color: H0.c2 }), 0, 1, 12.5, head); add(new T.CylinderGeometry(1.2, 1.2, 14, 6), dark, 6, 17, 0, head); add(new T.SphereGeometry(3.5, 8, 6), new T.MeshBasicMaterial({ color: 0xff5470 }), 6, 25, 0, head); }
    else { add(new T.SphereGeometry(14, 18, 14), skin, 0, 0, 0, head); for (const s of [-5, 5]) { add(new T.SphereGeometry(2.6, 8, 6), black, s, 2, 12.6, head); add(new T.SphereGeometry(0.9, 6, 4), white, s + 0.8, 3, 14.6, head); } }
    if (hk === 'yan') { const fl = [0xff7a1a, 0xffc23d, 0xff4d2e]; [[0, 16, -2, 22, 0], [-6, 13, -4, 16, -0.35], [6, 13, -4, 16, 0.35]].forEach(([x, y, z, h, rz], i) => { const c = add(new T.ConeGeometry(5.5, h, 7), new T.MeshBasicMaterial({ color: fl[i] }), x, y, z, head); c.rotation.z = rz; c.rotation.x = -0.3; }); for (const s of [-17, 17]) add(new T.SphereGeometry(7.5, 10, 8), dark, s, 50, 0, rig); }
    if (hk === 'teng') { const hood = add(new T.SphereGeometry(15.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), main, 0, 1, -1.5, head); hood.rotation.x = -0.35; const tip = add(new T.ConeGeometry(6, 18, 8), main, 0, 10, -14, head); tip.rotation.x = -1.9; const sc2 = add(new T.TorusGeometry(10, 3.2, 6, 16), acc, 0, 52, 0, rig); sc2.rotation.x = Math.PI / 2; const leaf = add(new T.SphereGeometry(9, 10, 8), acc, 0, 40, -12, rig); leaf.scale.set(0.5, 1.4, 0.25); }
    if (hk === 'yue') { add(new T.CylinderGeometry(21, 21, 2, 20), dark, 0, 10, 0, head); const hat = add(new T.ConeGeometry(14, 34, 16), main, 0, 27, -2, head); hat.rotation.x = -0.25; const moon = add(new T.TorusGeometry(5.5, 1.6, 6, 14, Math.PI * 1.3), new T.MeshBasicMaterial({ color: H0.c2 }), 0, 22, 9, head); moon.rotation.z = 0.9; const cape = add(new T.PlaneGeometry(30, 40), new T.MeshToonMaterial({ color: new T.Color(H0.c).multiplyScalar(0.55), gradientMap: r3.grad, side: T.DoubleSide }), 0, 32, -13, rig); cape.rotation.x = 0.18; }
    const arms = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * 17, 48, 0); rig.add(p); add(new T.CapsuleGeometry(4.5, 12, 4, 8), robot ? dark : main, 0, -9, 0, p); add(new T.SphereGeometry(hk === 'yan' ? 8.5 : 6, 10, 8), hk === 'yan' ? acc : robot ? main : skin, 0, -19, 0, p); return p; });
    const hook = new T.Group(); hook.position.set(0, -22, 4); arms[1].add(hook); // 手上拿着的小钩子（瞄准时会转）
    const gold = new T.MeshToonMaterial({ color: 0xffc83d, emissive: 0x4a3000, gradientMap: r3.grad });
    const arc = new T.Mesh(new T.TorusGeometry(6, 1.6, 6, 12, Math.PI * 1.4), gold); arc.position.y = -6; hook.add(arc); const shaft = new T.Mesh(new T.CylinderGeometry(1.2, 1.2, 10, 6), gold); hook.add(shaft);
    const ring = new T.Mesh(new T.RingGeometry(27, 33, 36), new T.MeshBasicMaterial({ color: 0xffd43b, transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.4; g.add(ring);
    const shadow = new T.Mesh(new T.CircleGeometry(24, 20), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.32, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.9; g.add(shadow);
    const shield = new T.Group(); shield.add(new T.Mesh(new T.SphereGeometry(44, 20, 14), new T.MeshBasicMaterial({ color: 0x74c0fc, transparent: true, opacity: 0.18, depthWrite: false }))); shield.add(new T.Mesh(new T.IcosahedronGeometry(45, 1), new T.MeshBasicMaterial({ color: 0xa5d8ff, wireframe: true, transparent: true, opacity: 0.45 }))); shield.position.y = 36; shield.visible = false; g.add(shield);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: r3.glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xff922b })); glow.scale.set(130, 130, 1); glow.position.y = 40; glow.visible = false; g.add(glow); // 有 😋 / ✨ 的时候身上发光
    return { g, rig, legs, arms, head, hook, ring, shield, glow, mats, hk, ph: 0, wk: 0, lx: null, ly: null, fl: 0 };
  }
  function gou3HookObj() { // 飞出去的钩子：金色的钩 + 一条链子
    const T = THREE, r3 = gou.r3, gold = new T.MeshToonMaterial({ color: 0xffc83d, emissive: 0x553600, gradientMap: r3.grad }), head = new T.Group();
    const shaft = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 18, 8), gold); shaft.rotation.x = Math.PI / 2; shaft.position.z = 4; head.add(shaft);
    const arc = new T.Mesh(new T.TorusGeometry(11, 2.8, 8, 16, Math.PI * 1.3), gold); arc.rotation.set(Math.PI / 2, 0, Math.PI * 0.35); arc.position.z = 12; head.add(arc);
    const tip = new T.Mesh(new T.ConeGeometry(4, 10, 8), gold); tip.rotation.x = Math.PI / 2; tip.position.set(9, 0, 20); head.add(tip);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: r3.glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xffe08a })); glow.scale.set(60, 60, 1); head.add(glow);
    const chain = new T.Mesh(new T.CylinderGeometry(1.8, 1.8, 1, 6), new T.MeshLambertMaterial({ color: 0xaab4bf }));
    r3.scene.add(head); r3.scene.add(chain); return { head, chain, glow };
  }
  function gou3Item(ty) { // 地上的道具：转来转去的宝石 + 图案 + 光圈（要勾的那种有大光圈）
    const T = THREE, r3 = gou.r3, I = GOU_IT[ty], grp = new T.Group(), tx = r3.itTex || (r3.itTex = {});
    if (!tx[ty]) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(255,250,230,.95)'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.strokeStyle = I.c; x.lineWidth = 10; x.stroke(); x.font = '70px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(I.e, 64, 68); tx[ty] = new T.CanvasTexture(c); tx[ty].colorSpace = T.SRGBColorSpace; }
    const big = I.hook ? 1.5 : 1;
    const gem = new T.Mesh(new T.OctahedronGeometry(11 * big), new T.MeshToonMaterial({ color: I.c, emissive: new T.Color(I.c).multiplyScalar(0.35), gradientMap: r3.grad })); grp.add(gem);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tx[ty], depthWrite: false })); sp.scale.set(36 * big, 36 * big, 1); grp.add(sp);
    const ring = new T.Mesh(new T.RingGeometry(18 * big, 26 * big, 28), new T.MeshBasicMaterial({ color: I.c, transparent: true, opacity: 0.7, depthWrite: false, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.5; grp.add(ring);
    if (I.hook) { const gl = new T.Sprite(new T.SpriteMaterial({ map: r3.glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: I.c })); gl.scale.set(140, 140, 1); gl.position.y = 26; grp.add(gl); }
    r3.scene.add(grp); return { grp, gem, sp, ring, big };
  }
  function gou3Draw(G, dt) {
    const r3 = gou.r3, T = r3.T, cv = r3.renderer.domElement, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return null;
    if (r3.W !== W || r3.H !== H) { r3.W = W; r3.H = H; r3.renderer.setSize(W, H, false); r3.cam.aspect = W / H; r3.cam.updateProjectionMatrix(); }
    const now = performance.now(), m = gou.me, iAmIn = gouIn(G, me.id) && !m.out, pick = G.ph === 'pick', cam = r3.cam;
    if (pick) { const sx = gouLand(W, H) ? 110 : 0; cam.position.set(700 + sx, 85, 1090); cam.lookAt(700 + sx, 40, 830); } // 横屏：英雄放左边，右边是选英雄的卡 // 选英雄：站在下面空地拍自己的英雄
    else { // 斜斜往下看，跟着自己；手机直的时候人放在上面一点
      const tanH = Math.tan(25 * Math.PI / 180) * (W / H), d = clamp(290 / tanH, 760, 1650), pit = 58 * Math.PI / 180, vw = 2 * d * tanH, vh = vw * H / W / Math.sin(pit);
      const [fx0, fy0] = gouCamTarget(G, W, H), lim = (c, v, w, m) => (v >= w + 2 * m ? w / 2 : clamp(c, v / 2 - m, w - v / 2 + m)), land = gouLand(W, H);
      const tx = lim(fx0, vw, GOU.W, land ? vw * 0.3 : 80), tz = lim(fy0, vh * 0.7, GOU.H, 80);
      if (!gou.cam) gou.cam = { x: tx, y: tz }; gou.cam.x += (tx - gou.cam.x) * Math.min(1, dt * 10); gou.cam.y += (tz - gou.cam.y) * Math.min(1, dt * 10);
      const sh = gou.shk > 0 ? gou.shk * 40 : 0, shx = (Math.random() - 0.5) * sh, shy = (Math.random() - 0.5) * sh;
      cam.position.set(gou.cam.x + shx, d * Math.sin(pit) + shy, gou.cam.y + d * Math.cos(pit)); cam.lookAt(gou.cam.x + shx, 0, gou.cam.y);
    }
    // 草丛：选英雄时收起来；自己躲的那团变透明
    const mb = iAmIn && !pick ? gouBush(m.x, m.y) : -1;
    r3.bushes.forEach((b, i) => { b.grp.visible = !pick; const op = i === mb ? 0.4 : 1; if (b.mat.opacity !== op) { b.mat.opacity = op; b.mat.depthWrite = op === 1; } });
    // 英雄
    const shown = new Set();
    G.ids.forEach(id => {
      const p = gouOf(id); if (!p || (pick ? id !== me.id : !gouVis(G, id, p))) return; // 选英雄只秀自己的（别人选什么写在卡上）；躲草丛 / 被吞的不画
      const hk = gouHero(G, id); let o = r3.pl[id]; if (!o || o.hk !== hk) { if (o) r3.scene.remove(o.g); o = r3.pl[id] = gou3Hero(hk); r3.scene.add(o.g); }
      shown.add(id); o.g.visible = true; const mine = id === me.id;
      if (pick) { // 选英雄：自己的在前面左右转
        o.g.position.set(700, 0, 830); o.g.rotation.y = Math.sin(now / 1400) * 0.9; o.g.scale.setScalar(1.3);
        o.ph += dt * 3; o.rig.position.y = Math.abs(Math.sin(o.ph)) * 1.5; o.legs[0].rotation.x = o.legs[1].rotation.x = 0; o.arms[0].rotation.x = Math.sin(o.ph) * 0.15; o.arms[1].rotation.x = -2.4; o.hook.rotation.y += dt * 8;
        o.ring.material.color.set(gouRingCol(G, id)); o.shield.visible = false; o.glow.visible = false; return;
      }
      o.g.scale.setScalar(1.3); // 打的时候放大一点，手机才看得清楚
      o.g.position.set(p.x, 0, p.y); o.g.rotation.y = Math.PI / 2 - (+p.face || 0);
      const mv = o.lx == null || dt <= 0 ? 0 : Math.hypot(p.x - o.lx, p.y - o.ly) / dt; o.lx = p.x; o.ly = p.y;
      const walking = Math.min(1, mv / 120); o.wk += (walking - o.wk) * Math.min(1, dt * 10); o.ph += dt * 14 * (0.25 + o.wk);
      const sw = Math.sin(o.ph) * 0.85 * o.wk, punch = p.punch > 0 || p.p, aiming = mine ? !!(gou.aim && gou.aim.k === 'h') || !!m.wind : p.a != null, stun = p.stun > 0 || (!mine && !gou.bots[id] && p.s);
      o.legs[0].rotation.x = sw; o.legs[1].rotation.x = -sw; o.rig.position.y = Math.abs(Math.sin(o.ph)) * 2.5 * o.wk;
      o.arms[0].rotation.x = punch ? -1.65 : -sw * 0.7; o.arms[0].position.z = punch ? 8 : 0;
      o.arms[1].rotation.x = aiming ? -2.7 : sw * 0.7; o.hook.rotation.y += dt * (aiming ? 16 : 0);
      o.rig.rotation.x = p.pull ? -0.35 : 0; o.head.rotation.z = stun ? Math.sin(now / 90) * 0.3 : 0;
      const fl = p.hitT > 0 ? 0.9 : mine && m.wind ? 0.35 : 0; if (fl !== o.fl) { o.fl = fl; for (const mt of o.mats) mt.emissive.setRGB(fl, fl * 0.8, fl * 0.3); }
      o.g.visible = !((p.inv > 0 || p.i) && Math.floor(now / 90) % 2);
      o.ring.material.color.set((p.spd > 0 || p.sp) && Math.floor(now / 120) % 2 ? '#fff3bf' : gouRingCol(G, id));
      o.shield.visible = p.sh > 0; if (o.shield.visible) o.shield.rotation.y += dt * 1.5;
      const gu = p.ult || p.u, gc = p.cl > 0 || p.c; o.glow.visible = !!(gu || gc); if (o.glow.visible) { o.glow.material.color.set(gc ? 0xf783ac : 0xff922b); const k = 110 + Math.sin(now / 150) * 20; o.glow.scale.set(k, k, 1); }
    });
    for (const [id, o] of Object.entries(r3.pl)) if (!shown.has(id)) o.g.visible = false;
    // 飞出去的钩子
    while (r3.hk.length < gou.hooks.length) r3.hk.push(gou3HookObj());
    r3.hk.forEach((o, i) => { const h = gou.hooks[i], ow = h && gouOf(h.by); o.head.visible = o.chain.visible = !!(h && ow) && !pick; if (!o.head.visible) return;
      const a = h.st === 'out' ? h.a : Math.atan2(h.y - ow.y, h.x - ow.x); o.head.position.set(h.x, 32, h.y); o.head.rotation.y = Math.PI / 2 - a; o.glow.material.color.set(h.u ? 0xff922b : 0xffe08a);
      const dx = h.x - ow.x, dz = h.y - ow.y, len = Math.max(1, Math.hypot(dx, dz)); o.chain.position.set(ow.x + dx / 2, 32, ow.y + dz / 2); o.chain.scale.set(1, len, 1); o.chain.quaternion.setFromUnitVectors(r3.up || (r3.up = new T.Vector3(0, 1, 0)), (r3.dv || (r3.dv = new T.Vector3())).set(dx / len, 0, dz / len)); });
    // 瞄准线：钩子黄色、闪现蓝色（短）
    const ma = r3.myAim, myA = gou.aim || (m.wind && { k: 'h', a: m.wind.a }); ma.visible = !!(myA && iAmIn && !pick);
    if (ma.visible) { const f = myA.k === 'f'; ma.position.set(m.x, 2, m.y); ma.rotation.y = Math.PI / 2 - myA.a; ma.scale.z = f ? GOU.F_DIST : GOU.H_RANGE; ma.material.color.set(f ? 0x74c0fc : m.wind ? 0xffa94d : 0xffd43b); ma.material.map.repeat.set(1, ma.scale.z / 36); ma.material.map.offset.y -= dt * 3; }
    const others = pick ? [] : G.ids.filter(id => id !== me.id).map(id => [id, gouOf(id)]).filter(([id, p]) => gouVis(G, id, p) && p.a != null);
    while (r3.aims.length < others.length) r3.aims.push(r3.mkStrip(0xff6b6b));
    r3.aims.forEach((s, i) => { const q = others[i]; s.visible = !!q; if (!q) return; s.material.color.set(gouFoe(G, me.id, q[0]) ? 0xff6b6b : 0x74c0fc); s.material.opacity = 0.45; s.position.set(q[1].x, 1.8, q[1].y); s.rotation.y = Math.PI / 2 - q[1].a; });
    // 道具
    const live = new Set();
    for (const it of pick ? [] : G.items || []) { if (gou.taken[it.i] || !GOU_IT[it.ty]) continue; live.add(String(it.i)); let o = r3.it[it.i]; if (!o) { o = r3.it[it.i] = gou3Item(it.ty); o.grp.position.set(it.x, 0, it.y); } const b = Math.sin(now / 300 + it.i); o.gem.position.y = 22 * o.big + b * 4; o.gem.rotation.y = now / 400; o.sp.position.y = 52 * o.big + b * 4; o.ring.scale.setScalar(1 + 0.15 * b); }
    for (const k of Object.keys(r3.it)) if (!live.has(k)) { r3.scene.remove(r3.it[k].grp); delete r3.it[k]; }
    r3.renderer.render(r3.scene, cam);
    const v = r3.v || (r3.v = new T.Vector3()), P = (x, y, h) => { v.set(x, h || 0, y).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; };
    const cx = gou.cam ? gou.cam.x : 700, cz = gou.cam ? gou.cam.y : 550, c0 = P(cx, cz, 0), c1 = P(cx + 100, cz, 0);
    return { P, ku: Math.hypot(c1.x - c0.x, c1.y - c0.y) / 100 };
  }
  GAMES.hook = {
    icon: '🪝', name: '勾勾乐', sub: '选英雄、躲草丛、勾人过来晕、吞人、五局三胜、可以组队、也有纯对决', tags: ['动作', '派对'], color: '#7b3fe4', min: 1, max: 8, chips: false, full: true, fresh: 3,
    how: '开局先选一个英雄（炎炎 / 阿藤 / 铁皮 / 月牙，只是样子不同）。五局三胜：有人倒下、剩最后一个人（组队 = 剩一队）就赢这一局，下一局大家满血重来；一局 60 秒，时间到比剩下的血。左边摇杆走路（电脑 WASD）。右边：🪝 勾是主要的伤害——按住方向会自己转圈（手指拖着可以自己转），放手后一下下才射出去，勾到人就扣一大截血、把他拉到你面前晕 1 秒多；钩子在飞 / 在拉人的时候可以 ⚡ 闪现，被拉的人跟着你走（往后闪就拉更远）。⚡ 闪现也是按住转方向、放手闪（10 秒一次）。👊 打 = 近身打一下（2.5 秒一次，自己对准最近的敌人），打被勾晕的人是连招。地图有草丛：躲进去敌人离远了看不到你，出手会现身。地上会长 ❤️ 补血、🛡️ 护盾（挡一次钩子）、👟 加速、🔄 冷却重置，走过去就捡。地图边缘会长 😋 吞噬和 ✨ 净化，走过去不算，要用钩子勾到才拿：😋 = 下一勾把人吞进肚子 2.4 秒一直扣血；✨ = 这一局多一个净化键，按了解晕 / 解被拉 / 从肚子出来，3 秒内再挡一个钩子（20 秒一次）。房主可以选「⚔️ 纯对决」（平地、没障碍、没道具）或地图（草地广场 / 草丛森林 / 石头峡谷 / 随机）和「红蓝组队」（同队打不到、勾不到；人不够电脑补）。电脑键盘：J 打、K / 空白键 按住勾、L / Shift 按住闪现、U 净化。',
    defaults: { mode: 'ffa', map: 'rand', pure: false }, teamOn: st => gopt(st, 'hook').mode === 'team', // 组队：准备画面让大家选红 / 蓝（app.js 的 lobbyTeams）
    settings(V) { const o = gopt(V, 'hook'), tm = o.mode === 'team', mp = o.map || 'rand', pu = o.pure === true || o.pure === 'true'; return `<label>玩法</label><div class="seg"><button class="${!tm ? 'on' : ''}" data-opt="hook:mode:ffa">👤 各打各的</button><button class="${tm ? 'on' : ''}" data-opt="hook:mode:team">👥 红蓝组队</button></div>${tm ? '<p class="hint">按「开始」后在准备画面点红队 / 蓝队选自己那边；人不够或两边不一样多，电脑会补到一样多（至少 2 打 2）。同队打不到、勾不到。</p>' : ''}<label>打法</label><div class="seg"><button class="${!pu ? 'on' : ''}" data-opt="hook:pure:false">🎁 道具 + 地图</button><button class="${pu ? 'on' : ''}" data-opt="hook:pure:true">⚔️ 纯对决</button></div>${pu ? '<p class="hint">平地、没有石头 / 草丛、没有任何道具，只靠走位、钩子、闪现、打。五局三胜照旧。</p>' : `<label>地图</label><div class="seg"><button class="${mp === 'rand' ? 'on' : ''}" data-opt="hook:map:rand">🎲 随机</button>${GOU_MK.map(k => `<button class="${mp === k ? 'on' : ''}" data-opt="hook:map:${k}">${GOU_MAPS[k].e} ${GOU_MAPS[k].n}</button>`).join('')}</div>`}`; },
    start(st, ids) {
      ids = ids.slice(); const o = gopt(st, 'hook'); let k = 0;
      const bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); return id; };
      let team = null;
      if (o.mode === 'team') {
        let sides = null;
        try { if (typeof lobbyTeams === 'function') { const r = lobbyTeams(st, ids); if (Array.isArray(r) && r.length >= 2 && r[0].concat(r[1]).length === ids.length) sides = [r[0].slice(), r[1].slice()]; } } catch {}
        if (!sides) { const hs = shuffle(ids); sides = [hs.filter((_, i) => i % 2 === 0), hs.filter((_, i) => i % 2 === 1)]; } // 大厅没选队：轮流分
        while ((sides[0].length < 2 || sides[1].length < 2 || sides[0].length !== sides[1].length) && sides[0].length + sides[1].length < 8) (sides[0].length <= sides[1].length ? sides[0] : sides[1]).push(bot()); // 电脑补到一样多
        ids = [...sides[0], ...sides[1]]; team = {}; sides[0].forEach(id => (team[id] = 0)); sides[1].forEach(id => (team[id] = 1));
      } else while (ids.length < 2) ids.push(bot());
      const hero = {}; ids.forEach(id => { if (isBot(id)) hero[id] = GOU_HK[Math.floor(Math.random() * GOU_HK.length)]; });
      const pure = o.pure === true || o.pure === 'true', map = pure ? 'flat' : GOU_MK.includes(o.map) ? o.map : GOU_MK[Math.floor(Math.random() * GOU_MK.length)];
      return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'pick', map, pure: pure ? 1 : 0, hero, picked: {}, team, items: [], itN: 0, round: 1, dead: {}, wins: {}, rw: null, ko: {}, rank: [], t0: Date.now() };
    },
    view: st => st.g, stop: gouStop,
    onMsg(m) {
      if (!gou) return; const now = performance.now();
      if (m.t === 'gom' && m.id !== me.id && !gou.bots[m.id]) { const p = gou.pos[m.id] || (gou.pos[m.id] = gouBody([m.x, m.y])); if (!m.e) gouNet(p, m); p.face = m.f; if (!(now < (p.hpHold || 0) && m.h > (p.hp || 0))) p.hp = m.h; p.s = m.s; p.i = m.i; p.inv = 0; p.p = m.p; p.a = m.a; p.out = 0; if (!(now < (p.ign || 0) && m.sh)) p.sh = m.sh ? (p.sh || GOU.SHIELD) : 0; p.sp = m.sp || 0; p.c = m.c || 0; p.cl = m.c ? 1 : 0; p.v = m.v || 0; p.u = m.u || 0; p.e = m.e || (now < (p.eT || 0) ? p.e : null); if (m.e) { p.x = p.tx = m.x; p.y = p.ty = m.y; } }
      if (m.t === 'gof' && m.id !== me.id && !gou.bots[m.id]) { gou.hooks = gou.hooks.filter(h => h.by !== m.id); gou.hooks.push({ by: m.id, ox: m.x, oy: m.y, x: m.x, y: m.y, a: m.a, d: 0, st: 'out', mine: false, tgt: null, u: m.u }); const p = gou.pos[m.id]; if (p) { p.a = null; p.v = 1; } sfx.whoosh(); }
      if (m.t === 'gox') gouOnHit(m);
      if (m.t === 'gob' && m.id !== me.id && !gou.bots[m.id]) { const p = gou.pos[m.id] || (gou.pos[m.id] = gouBody([m.x, m.y])); if (m.ko) { gou.fx.push({ k: 'ko', x: m.fx, y: m.fy, t: 0 }); gouPop(m.fx, m.fy - 50, '💥 KO', '#ff6b6b', 1); sfx.boom(); p.hpHold = 0; p.sh = 0; } else gou.fx.push({ k: 'blink', x: m.fx, y: m.fy, x2: m.x, y2: m.y, t: 0 }); p.x = p.tx = m.x; p.y = p.ty = m.y; p.nvx = p.nvy = 0; p.ign = 0; p.out = m.out ? 1 : 0; p.v = 1; }
      if (m.t === 'goi' && m.id !== me.id && !gou.bots[m.id]) { gou.taken[m.i] = 1; const p = gouOf(m.id), I = GOU_IT[m.ty]; if (p && I) { gou.fx.push({ k: 'ring', x: p.x, y: p.y, c: I.c, t: 0 }); gouPop(p.x, p.y - 58, I.e, I.c); if (m.ty === 'shield') p.sh = GOU.SHIELD; } if (role === 'host') gouItemGone(m.i); }
      if (m.t === 'goc' && m.id !== me.id && !gou.bots[m.id]) { const p = gou.pos[m.id]; if (p) { p.pull = null; p.ign = 0; p.s = 0; p.e = null; p.eT = 0; p.cl = 1; p.c = 1; p.x = p.tx = m.x; p.y = p.ty = m.y; gou.fx.push({ k: 'ring', x: p.x, y: p.y, c: '#f783ac', t: 0 }); gouPop(p.x, p.y - 52, '✨ 净化', '#f783ac'); } }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', pick = g.ph === 'pick', W = k => (g.wins || {})[k] || 0;
      const tm = id => (g.team && g.team[id] != null ? `<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${GOU_TC[g.team[id]]};margin-right:4px"></i>` : '');
      const head = g.team ? (g.winT >= 0 ? `${GOU_TN[g.winT]} 赢了` : '平手') : g.win ? esc(pname(g.win)) + ' 赢了' : '平手', mp = GOU_MAPS[g.map] || GOU_MAPS.plaza;
      const end = done ? `<div class="endcard"><h3>🪝 ${head}</h3><p class="hint">${g.pure ? '⚔️ 纯对决' : mp.e + ' ' + mp.n} · 五局三胜${g.team ? ` · 🔴 ${W('0')} : ${W('1')} 🔵` : ''}</p>${(g.rank || []).map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${g.team ? GOU_HERO[gouHero(g, id)].e : ['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${tm(id)}${esc(pname(id))}</span><b>${g.team ? '' : `赢 ${W(id)} 局 · `}打倒 ${g.ko[id] || 0}</b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="gouAgain">再打一场</button><button class="btn" id="gouLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const hum = g.ids.filter(id => !isBot(id)), myK = gouHero(g, V.you);
      const pk = pick ? `<div class="gou-pick"><div class="gou-pt">选英雄<b id="gouPickT">${GOU.PICK_T}</b></div><div class="gou-map">${g.pure ? '⚔️ 纯对决：平地、没道具' : `${mp.e} 地图：${mp.n}`}</div>${g.team && g.team[V.you] != null ? `<div class="gou-team" style="--tc:${GOU_TC[g.team[V.you]]}">你是 ${GOU_TN[g.team[V.you]]}</div>` : ''}${inG ? `<div class="gou-cards">${GOU_HK.map(k => { const H0 = GOU_HERO[k], who = g.ids.filter(id => id !== V.you && (g.picked || {})[id] && gouHero(g, id) === k); return `<button class="gou-card ${(g.picked || {})[V.you] && myK === k ? 'on' : ''}" data-gouhero="${k}" style="--hc:${H0.c};--hc2:${H0.c2}"><i>${H0.e}</i><b>${H0.n}</b><small>${H0.line}</small><span class="who">${who.map(id => `<em>${tm(id)}${esc(pname(id).slice(0, 3))}</em>`).join('')}</span></button>`; }).join('')}</div>` : ''}<p class="gou-ph">${hum.filter(id => (g.picked || {})[id]).length}/${hum.length} 选好了 · 只是样子不同，大家选好就开打 · 五局三胜</p></div>` : '';
      return {
        html: `<div class="cv" id="gouCv">${end}${pk}</div>${inG && !done && !pick ? '<div class="gou-pad"><div class="gou-joy" id="gouJoy"><b id="gouKnob"></b><small>摇杆走路</small></div><div class="gou-btns"><button class="gou-b f" id="gouF"><span>⚡</span><small>按住转 放手闪</small><i class="cdn"></i></button><button class="gou-b c" id="gouC" style="display:none"><span>✨</span><small>净化</small><i class="cdn"></i></button><button class="gou-b p" id="gouP"><span>👊</span><small>打</small><i class="cdn"></i></button><button class="gou-b h" id="gouH"><b class="ub">😋</b><span>🪝</span><small>按住转 放手勾</small><i class="cdn"></i></button></div></div>' : ''}`,
        bind() {
          const s = gouSetup(V), cv = $('#gouCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); }
          on('gouAgain', lobby.start); on('gouLobby', lobby.toLobby);
          document.querySelectorAll('[data-gouhero]').forEach(b => (b.onclick = () => gouPickHero(b.dataset.gouhero)));
          const joy = $('#gouJoy');
          if (joy) { const mv = e => { const b = joy.getBoundingClientRect(), jr = b.width * 0.31, dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, jr / (d || 1)), kn = $('#gouKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.joy = d > 6 ? { x: dx / d * Math.min(1, d / jr), y: dy / d * Math.min(1, d / jr) } : null; }; // 横屏摇杆小一点：推的距离跟着变
            joy.onpointerdown = e => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch {} s.joyPid = e.pointerId; joy.classList.add('on'); mv(e); }; joy.onpointermove = e => { if (s.joyPid === e.pointerId) mv(e); }; }
          for (const [sel, k] of [['#gouH', 'h'], ['#gouF', 'f']]) { // 钩子、闪现：按住转方向（拖着可以自己转），放手才出
            const b = $(sel); if (!b) continue;
            b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} s.h0 = { x: e.clientX, y: e.clientY }; gouAimStart('ptr', e.pointerId, k); };
            b.onpointermove = e => { if (!s.aim || s.aim.pid !== e.pointerId || !s.h0) return; const dx = e.clientX - s.h0.x, dy = e.clientY - s.h0.y; if (Math.hypot(dx, dy) > 14) gouAimDrag(Math.atan2(dy, dx)); };
          }
          const tap = (id, f) => { const b = $(id); if (b) b.onpointerdown = e => { e.preventDefault(); f(); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); }; };
          tap('#gouP', () => (s.hitQ = 1)); tap('#gouC', () => gouCleanse());
          if (done && fx.once('gouDone:' + g.seed)) { const won = g.team ? g.winT >= 0 && g.team[V.you] === g.winT : g.win === V.you; won ? (sfx.big(), fx.confetti()) : sfx.lose(); }
        },
      };
    },
  };
