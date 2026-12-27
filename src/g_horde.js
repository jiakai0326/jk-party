  // ═════════ 🧟 尸潮守夜（2026-12-22 加）═════════
  // 原创的合作守营地：1–6 个人（不够电脑队友补）晚上守一个小营地，怪一波一波从 4 个门进来。全部人倒下 = 输；顶完最后一波 = 赢。
  // 操作：左手摇杆走路；不用按就自动瞄准最近的怪、自动开枪；右下角圆盘拖 = 自己瞄。按钮：✋ 按住（救倒下的队友 / 修门）、💣 手雷、💨 翻滚。
  // 要喊的事：队友倒下要走过去按住救；门的路障被打坏要有人按住修（修的时候不能开枪，别人要帮忙挡）；📦 补给箱掉在随机位置（全队一起加）；
  //   🆘 抓手会抓住一个人（他动不了，别人把它打掉，或自己狂点挣脱）；🧨 炸弹虫要在门外打掉；👹 夜王会砸地（红圈快躲）。
  // 每波中间 10 秒：每人 3 选 1 升级（射速 / 伤害 / 血量 / 炮塔…）。同时大家站起来、门补一点。
  // 同步：房主的手机算怪、血、门、补给箱、波数（'hrs' 快照，排队只留最新）；每个人自己算自己的走路和开枪（不等网络）：
  //  · 'hrm' 我的位置 / 朝向 / 正在按住什么（POS_T）· 'hrh' 我打中了谁、多少血（0.12 秒一包）· 'hrg' 手雷 · 'hru' 我选的升级 · 'hre' 房主的事件（爆炸、倒下、门破、补给）
  //  · 打中由开枪的人判定（看到哪里打哪里，不觉得延迟），自己的画面先扣血、先倒；房主收到再真的扣。
  //  · 存进房间的只有：开局、第几波（g.wave）、结束的结果（g.ph / win / stat / rank）。
  // 一个人玩（只有你 + 电脑）：完全不用网络（hrdLocal）：不广播，状态直接改在自己手机。
  // 画面：three.js（cmLoad3）俯视 3D，怪用 InstancedMesh 一次画完；载不到 / 低于 18 帧 → 2D 俯视。
  const HRD = { H: 12, GW: 5, FIRE: 1.2, HP: 100, GATE: 100, SPD: 6.2, RANGE: 10, RATE: 5, DMG: 12, AMMO: 150, AMAX: 250, NADE: 2, NADE_R: 4.2, NADE_D: 90, NADE_T: 0.55, REV: 3, REV_HP: 0.4, FIX: 30, ACT_R: 2.6,
    DASH_CD: 3, DASH_T: 0.18, DASH_V: 24, PRE: 4.5, SHOP: 10, CAP: 46, SEND: 90, SNAP: 100, SLOW: 0.055, CRATE: 16, CR_TTL: 26, CR_R: 1.4, TUR_R: 9.5, TUR_RATE: 3, TUR_D: 7, BOT_K: 0.4, BOT_RATE: 0.75, SPAWN_R: 26, TAP: 10 };
  // 怪：r 半径、hp、sp 速度、dm 打人、cd 几秒打一下、gd 打门、c 身体颜色、ec 眼睛颜色、y 身体中心高度、ey 眼睛高度
  const HRD_T = [
    { n: '小鬼', r: 0.5, hp: 40, sp: 2.8, dm: 11, cd: 0.9, gd: 7, c: '#6dbb5c', ec: '#fff27a', y: 0.62, ey: 0.85 },
    { n: '飞毛腿', r: 0.4, hp: 18, sp: 4.9, dm: 10, cd: 0.7, gd: 3, c: '#cfd65a', ec: '#ffffff', y: 0.55, ey: 0.62 },
    { n: '大块头', r: 0.95, hp: 190, sp: 1.6, dm: 32, cd: 1.4, gd: 30, c: '#8a63b8', ec: '#ff9a3c', y: 1.05, ey: 1.5 },
    { n: '抓手', r: 0.55, hp: 75, sp: 3.4, dm: 9, cd: 1, gd: 5, c: '#d6527c', ec: '#ff3b3b', y: 0.95, ey: 1.5 },
    { n: '炸弹虫', r: 0.5, hp: 26, sp: 3.6, dm: 32, cd: 1, gd: 45, c: '#ff8a3c', ec: '#fff27a', y: 0.5, ey: 0.62 },
    { n: '夜王', r: 1.7, hp: 2200, sp: 1.5, dm: 34, cd: 1.6, gd: 45, c: '#5a4090', ec: '#ff3b3b', y: 1.7, ey: 2.4 },
  ];
  const HRD_GD = [[0, -1], [1, 0], [0, 1], [-1, 0]], HRD_GN = ['⬆️ 上门', '➡️ 右门', '⬇️ 下门', '⬅️ 左门'], HRD_PH = ['pre', 'fight', 'shop', 'end'];
  const HRD_CK = ['ammo', 'med', 'nade'], HRD_CR = { ammo: ['🔫', '弹药箱', '全队子弹 +90'], med: ['🩹', '医药箱', '全队补血 +40'], nade: ['💣', '手雷箱', '每人手雷 +1'] };
  const HRD_UP = { rate: ['🔥', '射速 +25%', '开枪更快'], dmg: ['💥', '伤害 +25%', '每一枪更痛'], hp: ['❤️', '血量 +40', '而且马上补满'], spd: ['👟', '跑快 15%', '逃跑、救人都更快'], tur: ['🤖', '放一座炮塔', '放在你现在站的地方，自己会打怪'],
    nade: ['💣', '手雷 +2', '而且炸得更大'], fix: ['🔧', '万能手', '修门、救人快一倍'], pierce: ['🔱', '穿透', '一枪多穿 1 只'], multi: ['🎯', '多射 1 发', '一次打出一排'], ammo: ['📦', '子弹 +150', '上限也 +100'] };
  let hrd = null;
  POS_T.add('hrm'); POS_T.add('hrs');
  (() => { const s = document.createElement('style'); s.textContent = `
#hrdCv{background:#0a0f16}
#hrdCv>canvas.hrd3d{z-index:0}
#hrdCv>canvas.hrd2d{z-index:1;pointer-events:none}
#hrdCv::after{content:'';position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .3s;box-shadow:inset 0 0 90px 30px rgba(220,30,30,.62)}
#hrdCv.low::after{opacity:.75;animation:hrdPulse 1s ease-in-out infinite}
#hrdCv.hurt::after{opacity:1;transition:none;animation:none}
@keyframes hrdPulse{50%{opacity:.3}}
.hrd-hud{position:absolute;inset:0;z-index:4;pointer-events:none;font-variant-numeric:tabular-nums}
.hrd-hp{position:absolute;left:calc(8px + env(safe-area-inset-left));top:8px;box-sizing:border-box;width:132px;padding:7px 10px 7px;border-radius:12px;background:rgba(18,29,65,.66);border:1px solid var(--hair2);box-shadow:0 6px 18px rgba(0,0,0,.35)}
.hrd-hpl{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--ink)}
.hrd-hpl span{width:14px;font-size:11px;text-align:center}
.hrd-hpl i{flex:1;height:7px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}
.hrd-hpl i b{display:block;height:100%;width:100%;border-radius:4px;background:linear-gradient(90deg,#4fbf77,#8fe3a8);transition:width .15s}
.hrd-hpl.low i b{background:linear-gradient(90deg,#d2443a,#ff7b6b)}
.hrd-hpl em{font-style:normal;font-weight:800;width:26px;text-align:right;color:var(--gold2)}
.hrd-st{display:flex;justify-content:space-between;margin-top:6px;font-size:12px;line-height:1;color:var(--ink);white-space:nowrap}
.hrd-st b{color:var(--gold2);font-weight:800}.hrd-st b.out{color:#ff7b6b}
.hrd-mid{position:absolute;left:50%;top:8px;transform:translateX(-50%);min-width:98px;padding:5px 11px 6px;border-radius:12px;background:rgba(18,29,65,.66);border:1px solid var(--hair2);text-align:center;line-height:1.15;white-space:nowrap}
.hrd-mid b{font:900 16px/1.15 var(--fd);color:var(--gold2)}
.hrd-mid span{display:block;font-size:11px;color:var(--ink);margin-top:2px}
.hrd-bossbar{display:none;height:6px;margin-top:5px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}
.hrd-bossbar.on{display:block}.hrd-bossbar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#9a4cff,#ff5b7a);transition:width .15s}
#hrdCv canvas.hrd-map{position:absolute;inset:auto;right:calc(8px + env(safe-area-inset-right));left:auto;top:8px;width:84px;height:84px;border-radius:12px;border:1px solid var(--hair2);box-shadow:0 6px 18px rgba(0,0,0,.4);background:rgba(18,29,65,.6)}
.hrd-say{position:absolute;left:50%;top:100px;transform:translateX(-50%);width:min(310px,84%);display:flex;flex-direction:column;align-items:center;gap:4px}
.hrd-say div{box-sizing:border-box;max-width:100%;padding:4px 12px;border-radius:99px;background:rgba(18,29,65,.74);border:1px solid var(--hair2);font-size:13px;line-height:18px;font-weight:800;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:rowin .22s both}
.hrd-say div.bad{background:rgba(120,20,16,.82);border-color:rgba(255,140,120,.5);color:#ffe0da}
.hrd-say div.ok{color:#bff0cf;border-color:rgba(120,220,150,.45)}
.hrd-say div.big{font:900 20px/26px var(--fd);color:var(--gold2);padding:5px 18px;border-color:var(--gold)}
.hrd-msg{position:absolute;left:50%;top:max(30%,212px);transform:translateX(-50%);box-sizing:border-box;width:min(290px,76%);padding:10px 14px;border-radius:16px;background:rgba(18,29,65,.6);border:1px solid var(--hair2);text-align:center;color:var(--ink);display:none}
.hrd-msg.on{display:block}
.hrd-msg h4{margin:0;font:900 44px/1 var(--fd);color:var(--gold2)}
.hrd-msg h5{margin:0;font:900 20px/1.2 var(--fd);color:var(--gold2)}
.hrd-msg p{margin:5px 0 0;font-size:12px;line-height:1.45;color:var(--ink);opacity:.92}
.hrd-msg p.m{color:var(--mute)}
.hrd-pad{position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;justify-content:space-between;align-items:flex-end;padding:0 calc(12px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));pointer-events:none;user-select:none;-webkit-user-select:none}
.hrd-pad>*{pointer-events:auto}
#hrdCv.out .hrd-pad{display:none}
.hrd-joy,.hrd-aim{position:relative;border-radius:50%;background:radial-gradient(circle,rgba(18,29,65,.3) 55%,rgba(255,207,61,.16));border:1px solid var(--hair2);touch-action:none;box-sizing:border-box}
.hrd-joy{width:124px;height:124px}
.hrd-joy b,.hrd-aim b{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe08a,#b88f45 70%,#5e4520);box-shadow:0 3px 10px rgba(0,0,0,.55);pointer-events:none}
.hrd-aim b{background:radial-gradient(circle at 35% 30%,#ffd0c4,#d2443a 70%,#5e1a14)}
.hrd-joy:not(.on) b,.hrd-aim:not(.on) b{transition:transform .12s ease-out}
.hrd-btns{position:relative;width:196px;height:186px;pointer-events:none}
.hrd-aim{pointer-events:auto;position:absolute;right:0;bottom:0;width:112px;height:112px}
.hrd-aim small{position:absolute;left:0;right:0;bottom:7px;text-align:center;font-size:9px;font-weight:700;color:var(--mute);pointer-events:none}
.hrd-aim.on small{display:none}
.hrd-b{pointer-events:auto;position:absolute;border-radius:50%;border:1px solid var(--hair2);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;line-height:1;touch-action:none;-webkit-tap-highlight-color:transparent;background:radial-gradient(circle at 40% 30%,rgba(41,63,121,.84),rgba(19,31,68,.88));box-shadow:0 6px 16px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08);overflow:hidden;padding:0}
.hrd-b span{position:relative;z-index:1}
.hrd-b small{position:relative;z-index:1;font-size:9px;font-weight:700;margin-top:3px;color:var(--mute);white-space:nowrap}
.hrd-b::after{content:'';position:absolute;inset:0;background:conic-gradient(rgba(0,0,0,.62) calc(var(--cd,0) * 1turn),transparent 0);pointer-events:none}
.hrd-b.ac{right:120px;bottom:4px;width:72px;height:72px;font-size:27px}
.hrd-b.nd{right:128px;bottom:86px;width:56px;height:56px;font-size:21px}
.hrd-b.ds{right:30px;bottom:122px;width:56px;height:56px;font-size:21px}
.hrd-b.ac.go{border:1.5px solid var(--gold);box-shadow:0 0 0 4px rgba(255,207,61,.2),0 6px 18px rgba(0,0,0,.5);animation:hrdGo .8s ease-in-out infinite}
.hrd-b.ac.go small{color:var(--gold2)}
.hrd-b.ac.sos{border:1.5px solid #ff7b6b;box-shadow:0 0 0 4px rgba(255,90,70,.25);animation:hrdGo .35s ease-in-out infinite}
.hrd-b.ac.dim{opacity:.45}
.hrd-b.on{border-color:var(--gold2);background:radial-gradient(circle at 40% 30%,rgba(120,92,48,.92),rgba(31,48,95,.94))}
.hrd-b.no{opacity:.4}
@keyframes hrdGo{50%{transform:scale(1.07)}}
.hrd-shop{position:absolute;inset:0;z-index:7;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(15,26,59,.82);padding:12px;box-sizing:border-box}
.hrd-shop.on{display:flex}
.hrd-shop h5{margin:0;font:900 21px var(--fd);color:var(--gold2)}
.hrd-shop p{margin:0;font-size:12px;color:var(--mute)}
.hrd-cards{display:flex;flex-direction:column;gap:10px;width:min(330px,100%)}
.hrd-card{display:flex;align-items:center;gap:12px;padding:13px 14px;border-radius:16px;border:1px solid var(--hair2);background:var(--panel);color:var(--ink);font:inherit;text-align:left;box-shadow:0 8px 22px rgba(0,0,0,.4);animation:rowin .25s both}
.hrd-card:nth-child(2){animation-delay:.06s}.hrd-card:nth-child(3){animation-delay:.12s}
.hrd-card>span{font-size:34px;line-height:1}
.hrd-card b{display:block;font-size:16px;color:var(--gold2)}.hrd-card small{display:block;margin-top:2px;font-size:12px;color:var(--mute)}
.hrd-card.on{border-color:var(--gold);box-shadow:0 0 0 3px rgba(255,207,61,.28)}
.hrd-card.off{opacity:.3}
.hrd-tbar{width:min(330px,100%);height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}
.hrd-tbar i{display:block;height:100%;background:var(--gold);border-radius:3px}
#hrdCv .endcard .erow b small{color:var(--mute)}
@media (orientation:landscape) and (max-height:560px){
.hrd-pad{padding:0 calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left))}
.hrd-joy{width:100px;height:100px}.hrd-joy b,.hrd-aim b{width:40px;height:40px;margin:-20px 0 0 -20px}
.hrd-btns{width:164px;height:146px}
.hrd-aim{width:92px;height:92px}.hrd-aim small{bottom:5px;font-size:8px}
.hrd-b small{font-size:8px;margin-top:2px}
.hrd-b.ac{right:98px;bottom:2px;width:60px;height:60px;font-size:22px}
.hrd-b.nd{right:104px;bottom:68px;width:46px;height:46px;font-size:17px}
.hrd-b.ds{right:24px;bottom:98px;width:46px;height:46px;font-size:17px}
.hrd-hp{width:144px;padding:6px 9px}
#hrdCv canvas.hrd-map{width:72px;height:72px}
.hrd-say{top:74px;width:min(300px,44%)}.hrd-say div:nth-child(n+3){display:none}
.hrd-say div{font-size:12px;line-height:16px;padding:3px 10px}.hrd-say div.big{font-size:16px;line-height:20px;padding:3px 14px}
.hrd-msg{top:auto;bottom:calc(8px + env(safe-area-inset-bottom));padding:6px 12px;width:min(270px,38%)}.hrd-msg h4{font-size:30px}.hrd-msg h5{font-size:16px}.hrd-msg p{margin-top:2px;font-size:11px}.hrd-msg p.m{display:none}
.hrd-shop{gap:8px}.hrd-shop h5{font-size:18px}
.hrd-cards{flex-direction:row;width:min(660px,100%)}
.hrd-card{flex:1;flex-direction:column;text-align:center;gap:6px;padding:12px 8px}
.hrd-tbar{width:min(660px,100%)}
}
`; document.head.appendChild(s); })();

  // ── 小工具 ──
  const hrdG = () => S && S.phase === 'play' && S.game === 'horde' && S.g;
  const hrdLocal = G => { G = G || hrdG(); return !!G && role === 'host' && G.ids.includes(me.id) && G.ids.every(id => id === me.id || isBot(id)) && S.players.every(p => p.id === me.id || p.bot || isBot(p.id)); }; // 房间里只有我 + 电脑：不用网络
  function hrdSave(fn, sure) { // 一个人玩：直接改自己手机的状态（不碰服务器）；有别人：照常 save
    if (!hrdLocal()) return sure ? saveSure(fn, () => role === 'host') : save(fn);
    const next = JSON.parse(JSON.stringify(S)); if (fn(next) === false) return Promise.resolve(false);
    S = next; render(); return Promise.resolve(true);
  }
  const hrdSend = m => { if (!hrdLocal()) bcast(m); };
  function hrdNow(m) { if (hrdLocal()) return; bcast(m); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 手雷 / 事件：不排队，马上送
  const hrdOf = id => (!hrd ? null : id === me.id ? hrd.me : hrd.bots[id] || hrd.pos[id]);
  const hrdUp = G => G.ids.filter(id => !hrd.down[id]); // 还站着的人
  const hrdName = id => (id === me.id ? '你' : pname(id));
  const hrdStatOf = id => hrd.stat[id] || (hrd.stat[id] = { k: 0, d: 0, r: 0, g: 0, dn: 0 });
  const hrdBossW = (N, w) => (N <= 5 ? w === N : w === 4 || w === N); // 哪一波有夜王
  const hrdBody = (x, z) => ({ x, z, a: -Math.PI / 2, ft: 0, fl: 0, mv: 0, walk: 0, act: '', fx: 1, dash: 0, dcd: 0, f: 0, lf: 0 });
  function hrdClamp(b) { // 人只能在营地里面；营火不能踩
    const L = HRD.H - 0.55; b.x = clamp(b.x, -L, L); b.z = clamp(b.z, -L, L);
    const d = Math.hypot(b.x, b.z), m = HRD.FIRE + 0.45; if (d < m) { if (d < 1e-3) b.x = m; else { b.x *= m / d; b.z *= m / d; } }
  }
  function hrdNet(p, x, z) { // 网络来的位置：记下要去哪里和速度，画的时候顺顺地追过去
    const now = performance.now(), dtn = clamp((now - (p.nt || now - 100)) / 1000, 0.03, 0.6);
    if (p.tx != null && Math.hypot(x - p.tx, z - p.tz) < 8) { p.nvx = (x - p.tx) / dtn; p.nvz = (z - p.tz) / dtn; } else { p.nvx = p.nvz = 0; p.x = x; p.z = z; }
    p.tx = x; p.tz = z; p.nt = now;
  }
  function hrdGlide(p, dt, now) {
    if (p.tx == null) return; const age = Math.min(0.25, (now - p.nt) / 1000), gx = p.tx + (p.nvx || 0) * age, gz = p.tz + (p.nvz || 0) * age, k = Math.min(1, dt * 12), ox = p.x, oz = p.z;
    p.x += (gx - p.x) * k; p.z += (gz - p.z) * k; const d = Math.hypot(p.x - ox, p.z - oz); if (d > 0.004) { p.fa = Math.atan2(p.z - oz, p.x - ox); p.mv = 1; } else p.mv = 0;
  }
  // ── 特效（每台手机自己画）──
  function hrdSay(html, cls) { const h = hrd; if (!h) return; h.says.unshift({ h: html, c: cls || '', t: performance.now() }); h.says = h.says.slice(0, 3); h.sayDirty = 1; }
  function hrdTracer(x0, z0, x1, z1, mine) { const h = hrd; h.tr.push({ x0, z0, x1, z1, t: 0, mine: mine ? 1 : 0 }); if (h.tr.length > 44) h.tr.shift(); }
  function hrdNum(x, z, txt, c, big) { const h = hrd; h.nums.push({ x: x + (Math.random() - 0.5) * 0.6, z, txt, c: c || '#fff', big: big ? 1 : 0, t: 0 }); if (h.nums.length > 22) h.nums.shift(); }
  function hrdPart(x, y, z, n, c, v) { const h = hrd; for (let i = 0; i < n && h.parts.length < 150; i++) { const a = Math.random() * 6.283, s = (0.4 + Math.random() * 0.6) * (v || 5); h.parts.push({ x, y, z, vx: Math.cos(a) * s, vy: 2 + Math.random() * 4, vz: Math.sin(a) * s, t: 0, T: 0.35 + Math.random() * 0.3, c }); } }
  function hrdShakeAt(x, z, k) { const h = hrd, d = Math.hypot(x - h.me.x, z - h.me.z); h.shake = Math.max(h.shake, k * clamp(1.3 - d / 14, 0, 1)); }
  function hrdBoomFx(x, z, r, slam) { const h = hrd, now = performance.now(); h.booms.push({ x, z, r, t: 0, slam: slam ? 1 : 0 }); if (h.booms.length > 6) h.booms.shift(); hrdPart(x, 0.6, z, slam ? 10 : 16, slam ? '#c9b8ff' : '#ffb24a', 9); hrdShakeAt(x, z, slam ? 0.7 : 0.6); if (now - (h.boomAt || 0) > 120) { h.boomAt = now; sfx.boom(); if (Math.hypot(x - h.me.x, z - h.me.z) < 9) fx.vib(40); } }
  function hrdDeathFx(e) { const h = hrd, T = HRD_T[e.k], now = performance.now(); hrdPart(e.x, T.y, e.z, e.k === 5 ? 40 : e.k === 2 ? 14 : 7, T.c, e.k === 5 ? 10 : 5); if (e.k === 5) { sfx.boom(); h.shake = Math.max(h.shake, 0.8); } else if (now - (h.popAt || 0) > 70) { h.popAt = now; sfx.pop(); } }
  function hrdOuch(k) { const h = hrd, now = performance.now(); h.hurt = 0.3; h.shake = Math.max(h.shake, 0.35 * k); if (now - (h.ouchAt || 0) > 240) { h.ouchAt = now; sfx.hit(); fx.vib(k >= 1 ? [50, 30, 50] : 25); } }
  // ── 瞄准 / 开枪（谁开枪谁判定）──
  function hrdAuto(b, range, by) { // 自动瞄准：最近的；抓着队友的抓手最优先，已经进营地的先打
    let best = null, bs = 1e9;
    for (const e of hrd.en.values()) { if (e.gone || e.hp <= 0) continue; const d = Math.hypot(e.x - b.x, e.z - b.z) - HRD_T[e.k].r; if (d > range) continue; let s = d; if (e.st === 3 && hrd.grab[by] !== e.id) s -= 40; else if (e.st >= 2) s -= 4; else if (e.st === 1) s -= 1.5; if (s < bs) { bs = s; best = e; } }
    return best;
  }
  function hrdAimPick(b, ang) { // 自己瞄：方向差不多（17 度以内）就吸过去
    let best = null, bs = 0.3;
    for (const e of hrd.en.values()) { if (e.gone || e.hp <= 0) continue; const dx = e.x - b.x, dz = e.z - b.z, d = Math.hypot(dx, dz); if (d - HRD_T[e.k].r > HRD.RANGE) continue; let da = Math.atan2(dz, dx) - ang; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); const s = da + d * 0.006; if (s < bs) { bs = s; best = e; } }
    return best;
  }
  function hrdRayHits(b, a) { // 这条线上的怪，近的排前面
    const dx = Math.cos(a), dz = Math.sin(a), hits = [];
    for (const e of hrd.en.values()) { if (e.gone || e.hp <= 0) continue; const rx = e.x - b.x, rz = e.z - b.z, t = rx * dx + rz * dz, R = HRD_T[e.k].r; if (t < -R || t > HRD.RANGE + R) continue; if (Math.abs(rx * dz - rz * dx) < R + 0.3) hits.push([Math.max(0, t - R * 0.6), e]); }
    return hits.sort((p, q) => p[0] - q[0]);
  }
  function hrdShoot(by, b, ang, dmg, pierce, multi) {
    const n = 1 + (multi || 0), mine = by === me.id;
    for (let i = 0; i < n; i++) {
      const a = ang + (n > 1 ? (i - (n - 1) / 2) * 0.13 : 0) + (Math.random() - 0.5) * 0.025, hits = hrdRayHits(b, a), k = Math.min(hits.length, 1 + (pierce || 0));
      for (let j = 0; j < k; j++) hrdDmg(by, hits[j][1], dmg);
      const end = hits.length > (pierce || 0) ? hits[pierce || 0][0] + 0.2 : HRD.RANGE;
      hrdTracer(b.x + Math.cos(a) * 0.75, b.z + Math.sin(a) * 0.75, b.x + Math.cos(a) * end, b.z + Math.sin(a) * end, mine);
    }
    b.fl = 0.06; b.lf = performance.now();
    if (mine) { sfx.shoot(); } else { hrd.shN = (hrd.shN || 0) + 1; if (hrd.shN % 4 === 0) sfx.shoot(); }
  }
  function hrdDmg(by, e, dmg) { // 一枪打中：房主直接扣；别人先在自己画面扣（php），0.12 秒一包告诉房主
    const h = hrd; e.fl = 0.09;
    if (by === me.id) hrdNum(e.x, e.z, Math.round(dmg), e.k === 5 ? '#ffb4a8' : '#fff');
    if (role === 'host') return hrdHostDmg(by, e, dmg);
    if (by !== me.id) return;
    e.php = (e.php != null ? e.php : e.hp) - dmg; e.pt = performance.now(); h.hq[e.id] = (h.hq[e.id] || 0) + dmg;
    if (e.php <= 0) { e.gone = e.pt; hrdDeathFx(e); }
  }
  // ── 房主：怪、血、门、补给、波数 ──
  function hrdEv(m) { hrdOnEv(m); hrdNow(m); } // 房主的事件：自己先看到，再告诉大家
  function hrdHostDmg(by, e, dmg) { if (e.hp <= 0) return; const d = Math.min(e.hp, dmg); e.hp -= dmg; e.fl = 0.09; if (by) hrdStatOf(by).d += d; if (e.hp <= 0) hrdKill(e, by); }
  function hrdKill(e, by) {
    const h = hrd; e.hp = 0; h.en.delete(e.id); if (e.st === 3 && h.grab[e.vic] === e.id) delete h.grab[e.vic];
    if (by) hrdStatOf(by).k++; hrdDeathFx(e);
    if (e.k === 5) { h.slam = null; hrdEv({ t: 'hre', k: 'bk' }); }
    if (e.k === 4) hrdBlast(e.x, e.z, 3.4, 60, by, 0); // 炸弹虫被打死：炸到旁边的怪
  }
  function hrdBlast(x, z, r, dmg, by, pdmg, noEv) { // 爆炸：炸怪（越中间越痛），pdmg > 0 也炸人
    const h = hrd, G = hrdG(); if (!noEv) { const m = { t: 'hre', k: 'ex', x: +x.toFixed(1), z: +z.toFixed(1), r }; hrdOnEv(m); hrdSend(m); } // 爆炸只是画面：排队送就好（一串炸弹虫不会塞爆网络）
    for (const e of [...h.en.values()]) { if (e.hp <= 0) continue; const d = Math.hypot(e.x - x, e.z - z) - HRD_T[e.k].r; if (d < r) hrdHostDmg(by, e, dmg * (1 - 0.5 * Math.max(0, d) / r)); }
    if (pdmg && G) for (const id of hrdUp(G)) { const p = hrdOf(id); if (p && Math.hypot(p.x - x, p.z - z) < r) hrdHurt(G, id, pdmg); }
  }
  function hrdGateHit(i, d) {
    const h = hrd; if (h.gates[i] <= 0) return; h.gates[i] = Math.max(0, h.gates[i] - d); h.gfl[i] = 0.15;
    if (h.gates[i] <= 0) { h.gw[i] = 0; hrdEv({ t: 'hre', k: 'gt', i }); }
    else if (h.gates[i] < HRD.GATE * 0.4 && !h.gw[i]) { h.gw[i] = 1; hrdEv({ t: 'hre', k: 'gl', i }); }
  }
  function hrdHurt(G, id, dmg, quiet) {
    const h = hrd; if (h.down[id] || h.hp[id] == null || h.ph !== 'fight') return;
    h.hp[id] = Math.max(0, h.hp[id] - dmg * h.dk); if (id === me.id) hrdOuch(quiet ? 0.3 : 1);
    if (h.hp[id] <= 0) { h.down[id] = 1; h.rev[id] = 0; hrdStatOf(id).dn++; delete h.grab[id]; hrdEv({ t: 'hre', k: 'dn', id }); if (!hrdUp(G).length) hrdEnd(G, 0); }
  }
  const hrdEff = G => G.ids.reduce((a, id) => a + (isBot(id) ? 0.5 : 1), 0); // 算几个人：电脑队友只算半个
  // 怪一群一群来：一次同时冲 gn 个门，每个门 pk 只（人越多、越后面越多）；一个人玩少冲一个门
  const hrdPulse = (G, w, n) => { const t = w / G.n; return [clamp(Math.round((2 + w * (G.n <= 5 ? 0.7 : 0.45) + n * 0.8) * [0.75, 1, 1.3][G.diff] * (n < 1.5 ? 0.85 : 1)), 3, 10), Math.max(1, (t <= 0.25 ? 1 : t <= 0.7 ? 2 : 3) - (n < 1.5 ? 1 : 0))]; };
  function hrdWaveList(G, w, n) { // 这一波有哪些怪
    const N = G.n, t = w / N, pc = (0.4 + 0.6 * n) * [0.7, 1, 1.35][G.diff], boss = hrdBossW(N, w), L = [], [pk, gn] = hrdPulse(G, w, n);
    const cnt = Math.max(5, Math.round((t > 0.6 ? 7 : 6) * pk * gn * (boss ? 0.55 : 1)));
    const wt = [10, w >= 2 ? 3 + 5 * t : 0, 0, 0, t >= 0.45 && w >= 3 ? 2.5 : 0], sum = wt.reduce((a, b) => a + b, 0);
    for (let i = 0; i < cnt; i++) { let r = Math.random() * sum, k = 0; while (k < 4 && r > wt[k]) r -= wt[k++]; L.push(k); }
    const put = (k, c) => { for (let i = 0; i < c; i++) L.splice(3 + Math.floor(Math.random() * Math.max(1, L.length - 3)), 0, k); };
    if (w >= 3 || t >= 0.4) put(3, 1 + Math.floor(n / 3) + (t > 0.8 ? 1 : 0)); // 抓手
    if (t >= 0.6) put(2, Math.max(1, Math.round((w - N * 0.5) * 0.5 * Math.sqrt(pc)))); // 大块头
    if (boss) L.splice(Math.min(L.length, 4), 0, 5);
    return L;
  }
  function hrdWaveGo(G, w) {
    const h = hrd, n = hrdEff(G); h.queue = hrdWaveList(G, w, n); [h.pkN, h.pgN] = hrdPulse(G, w, n); h.spI = clamp(5.5 + 0.4 * w, 5, 8); h.spT = 0; h.pk = 0; h.pg = 0; h.pgs = [0]; h.wt = 0; h.crT = 9; h.frozen = 0;
    h.hk = 1 + (w - 1) * (G.n <= 5 ? 0.22 : 0.13); const o = shuffle([0, 1, 2, 3]).slice(0, w === 1 ? 2 : w === 2 ? 3 : 4); h.wg = [...o, o[0], o[0]]; // 这一波走哪几个门（第一个是主力）
    h.left = h.queue.length; hrdPhase('fight', w);
    if (w > 1) hrdSave(st => { if (!st.g || st.game !== 'horde' || st.g.ph !== 'play' || st.g.seed !== G.seed || st.g.wave >= w) return false; st.g.wave = w; }, 1);
  }
  function hrdShopGo(G) { // 一波打完：大家站起来、补一点血、门补 40%，10 秒选升级
    const h = hrd; h.pt = HRD.SHOP; h.picked = {}; h.slam = null; h.grab = {}; h.crates = [];
    for (const id of G.ids) { delete h.down[id]; h.rev[id] = 0; h.hp[id] = Math.max(h.hp[id], Math.round(h.mx[id] * 0.6)); }
    h.gates = h.gates.map(v => Math.min(HRD.GATE, v + HRD.GATE * 0.4)); h.gw = [0, 0, 0, 0];
    hrdPhase('shop', h.wave);
    for (const [id, b] of Object.entries(h.bots)) hrdHostPick(G, id, ['rate', 'dmg', 'hp', 'hp', 'dmg', 'hp'][Math.floor(Math.random() * 6)], b.x, b.z);
  }
  function hrdHostPick(G, id, k, x, z) {
    const h = hrd; if (!G.ids.includes(id) || !HRD_UP[k]) return; h.picked[id] = k;
    if (k === 'hp') { h.mx[id] += 40; h.hp[id] = h.mx[id]; }
    if (k === 'tur' && h.tur.length < 10) { const t = { x: clamp(+x || 0, -HRD.H + 1, HRD.H - 1), z: clamp(+z || 0, -HRD.H + 1, HRD.H - 1), by: id, ft: 0, a: 0 }; hrdClamp(t); h.tur.push(t); }
    const b = h.bots[id]; if (b) { if (k === 'rate') b.up.rate *= 1.25; if (k === 'dmg') b.up.dmg *= 1.25; if (k === 'pierce') b.up.pierce = Math.min(2, b.up.pierce + 1); if (k === 'multi') b.up.multi = Math.min(2, b.up.multi + 1); }
  }
  function hrdSpawn(G, k, at) {
    const h = hrd, T = HRD_T[k], gi = at ? at.gate : h.pg, g = HRD_GD[gi], d = h.wave === 1 && h.wt < 5 ? 19 : HRD.SPAWN_R + Math.random() * 4, lat = (Math.random() - 0.5) * 9;
    const hp = Math.round(k === 5 ? T.hp * (0.4 + 0.6 * hrdEff(G)) * h.dk * (h.wave < G.n ? 0.55 : 1) : T.hp * h.hk);
    const e = { id: h.nid++, k, x: at ? at.x : g[0] * d - g[1] * lat, z: at ? at.z : g[1] * d + g[0] * lat, hp, mx: hp, st: at ? at.st : 0, gate: gi, off: (Math.random() - 0.5) * (HRD.GW - 1.4 - (k === 5 ? 2.4 : 0)), cd: Math.random() * 0.5, age: 0, tgt: null, tt: 0, fl: 0, fa: Math.atan2(-g[1], -g[0]), sl: 3, sm: 6, slT: 0 };
    h.en.set(e.id, e); return e;
  }
  function hrdSim(G, dt) { // 怪：走到门口 → 打路障 → 门破了走进来 → 追最近的人
    const h = hrd, H = HRD.H, up = hrdUp(G), arr = [...h.en.values()];
    for (const e of arr) {
      if (e.hp <= 0) continue; const T = HRD_T[e.k], g = HRD_GD[e.gate], tx = -g[1], tz = g[0], sp = T.sp * (e.age > 70 ? 1.5 : 1); e.age += dt; e.cd = Math.max(0, e.cd - dt);
      if (e.age > 110) { hrdHostDmg(null, e, e.mx * 0.2 * dt); if (e.hp <= 0) continue; } // 卡太久的怪自己化掉（一波不会打不完）
      const go = (px, pz, stop) => { const dx = px - e.x, dz = pz - e.z, d = Math.hypot(dx, dz); if (d > (stop || 0.05)) { const s = Math.min(d - (stop || 0), sp * dt); e.x += dx / d * s; e.z += dz / d * s; e.fa = Math.atan2(dz, dx); } return d; };
      if (e.st === 0 || e.st === 1) {
        const along = e.x * g[0] + e.z * g[1] - H, lat = e.x * tx + e.z * tz, inLane = Math.abs(lat) < HRD.GW / 2;
        if ((h.gates[e.gate] <= 0 || e.k === 1 || e.k === 3) && along < T.r + 3 && inLane) e.st = 4;
        else if (along < T.r + 1.25 && inLane) { // 到门口了：打路障
          e.st = 1; e.fa = Math.atan2(-g[1], -g[0]);
          if (e.k === 4) { h.en.delete(e.id); e.hp = 0; hrdGateHit(e.gate, T.gd); hrdBlast(e.x, e.z, 3.2, 50, null, T.dm); continue; }
          if (e.cd <= 0) { e.cd = T.cd; hrdGateHit(e.gate, T.gd * h.dk); }
        } else { e.st = 0; go(g[0] * (H + 0.9 + T.r) + tx * e.off, g[1] * (H + 0.9 + T.r) + tz * e.off); }
      } else if (e.st === 4) { if (go(g[0] * (H - 1.5 - T.r) + tx * e.off, g[1] * (H - 1.5 - T.r) + tz * e.off) < 0.4) e.st = 2; }
      else if (e.st === 2) {
        e.tt -= dt; if (e.tt <= 0 || !e.tgt || h.down[e.tgt]) { e.tt = 0.5; let best = null, bd = 1e9; for (const id of up) { if (h.down[id]) continue; const p = hrdOf(id); if (!p) continue; let d = Math.hypot(p.x - e.x, p.z - e.z); if (h.grab[id] && e.k === 3) d += 50; if (d < bd) { bd = d; best = id; } } e.tgt = best; }
        const p = e.tgt && hrdOf(e.tgt);
        if (e.k === 5 && e.slT > 0) { // 夜王砸地：红圈 1.1 秒，圈里的人扣血
          e.slT -= dt; h.slam = { x: e.x, z: e.z, r: 4.6, p: clamp(1 - e.slT / 1.1, 0, 1) };
          if (e.slT <= 0) { h.slam = null; hrdEv({ t: 'hre', k: 'sl', x: +e.x.toFixed(1), z: +e.z.toFixed(1), r: 4.6 }); for (const id of hrdUp(G)) { const q = hrdOf(id); if (q && Math.hypot(q.x - e.x, q.z - e.z) < 4.6) hrdHurt(G, id, T.dm * 1.2); } }
          continue;
        }
        if (!p) go(0, 3.5, 2);
        else {
          const d = go(p.x, p.z, T.r + 0.5);
          if (d < T.r + 0.8) {
            if (e.k === 3 && !h.grab[e.tgt]) { e.st = 3; e.vic = e.tgt; h.grab[e.tgt] = e.id; hrdEv({ t: 'hre', k: 'gb', id: e.tgt }); }
            else if (e.k === 4) { h.en.delete(e.id); e.hp = 0; hrdBlast(e.x, e.z, 3.2, 50, null, T.dm); continue; }
            else if (e.cd <= 0) { e.cd = T.cd; hrdHurt(G, e.tgt, T.dm); }
          }
          if (e.k === 5) {
            e.sl -= dt; if (e.sl <= 0 && d < 6.5) { e.sl = 3.8; e.slT = 1.1; }
            e.sm -= dt; if (e.sm <= 0) { e.sm = 7; for (let i = 0; i < 2; i++) if (h.en.size < HRD.CAP) hrdSpawn(G, 0, { gate: e.gate, x: e.x + (Math.random() - 0.5) * 3, z: e.z + (Math.random() - 0.5) * 3, st: 2 }); }
          }
        }
      } else if (e.st === 3) { // 抓着人：贴在他身上，一直扣血
        const v = hrdOf(e.vic); if (!v || h.down[e.vic] || h.grab[e.vic] !== e.id) { if (h.grab[e.vic] === e.id) delete h.grab[e.vic]; e.st = 2; e.tgt = null; e.cd = 1.2; }
        else { e.x = v.x + 0.45; e.z = v.z - 0.3; e.fa = Math.PI; hrdHurt(G, e.vic, T.dm * dt, 1); }
      }
    }
    for (let i = 0; i < arr.length; i++) { // 怪跟怪不叠在一起
      const a = arr[i]; if (a.hp <= 0 || a.st === 3) continue; const ra = HRD_T[a.k].r;
      for (let j = i + 1; j < arr.length; j++) {
        const b = arr[j]; if (b.hp <= 0 || b.st === 3) continue; const m = (ra + HRD_T[b.k].r) * 0.9, dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > m || Math.abs(dz) > m) continue;
        const d = Math.hypot(dx, dz); if (d >= m) continue; const k = m - d, ux = d > 1e-3 ? dx / d : 1, uz = d > 1e-3 ? dz / d : 0, wa = a.k === 5 ? 0.08 : b.k === 5 ? 0.92 : 0.5;
        a.x -= ux * k * wa; a.z -= uz * k * wa; b.x += ux * k * (1 - wa); b.z += uz * k * (1 - wa);
      }
    }
    for (const e of arr) { // 外面的不穿过篱笆，里面的不出去、不踩营火
      if (e.hp <= 0 || e.st === 3) continue; const T = HRD_T[e.k];
      if (e.st <= 1) { const g = HRD_GD[e.gate], al = e.x * g[0] + e.z * g[1] - H, mn = T.r * 0.7; if (al < mn) { e.x += g[0] * (mn - al); e.z += g[1] * (mn - al); } }
      else if (e.st === 2) { const L = H - T.r * 0.6; e.x = clamp(e.x, -L, L); e.z = clamp(e.z, -L, L); const d = Math.hypot(e.x, e.z), m = HRD.FIRE + T.r * 0.7; if (d < m && d > 1e-3) { e.x *= m / d; e.z *= m / d; } }
    }
  }
  function hrdActs(G, dt) { // 谁在按住救人 / 修门
    const h = hrd, held = {};
    for (const id of G.ids) {
      if (h.down[id] || h.grab[id]) continue; const p = hrdOf(id), a = p && p.act; if (!a) continue; const k = clamp(+p.fx || 1, 1, 8) * (isBot(id) ? 0.5 : 1); // 电脑队友手慢一半
      if (a[0] === 'r') {
        const tid = a.slice(1), q = hrdOf(tid); if (!h.down[tid] || !q || Math.hypot(q.x - p.x, q.z - p.z) > HRD.ACT_R + 1.2) continue;
        held[tid] = 1; h.rev[tid] = (h.rev[tid] || 0) + dt / HRD.REV * k;
        if (h.rev[tid] >= 1) { delete h.down[tid]; h.rev[tid] = 0; h.hp[tid] = Math.round(h.mx[tid] * HRD.REV_HP); hrdStatOf(id).r++; hrdEv({ t: 'hre', k: 'rv', id: tid, by: id }); }
      } else if (a[0] === 'g') {
        const i = +a[1], g = HRD_GD[i]; if (!g || h.gates[i] >= HRD.GATE || Math.hypot(g[0] * HRD.H - p.x, g[1] * HRD.H - p.z) > HRD.ACT_R + 2.4) continue;
        const add = Math.min(HRD.GATE - h.gates[i], HRD.FIX * k * dt); h.gates[i] += add; hrdStatOf(id).g += add; if (h.gates[i] > HRD.GATE * 0.6) h.gw[i] = 0;
      }
    }
    for (const id of Object.keys(h.down)) if (!held[id] && h.rev[id] > 0) h.rev[id] = Math.max(0, h.rev[id] - dt * 0.25);
  }
  function hrdCrates(G, dt) { // 补给箱：掉在营地里随机的地方，谁走到谁捡，全队一起加
    const h = hrd, up = hrdUp(G); h.crT -= dt;
    if (h.crT <= 0 && h.crates.length < 2) {
      h.crT = HRD.CRATE * (0.8 + Math.random() * 0.5); const ty = ['ammo', 'med', 'ammo', 'nade'][h.crN++ % 4]; let x = 0, z = 5;
      for (let k = 0; k < 40; k++) { x = (Math.random() - 0.5) * 2 * (HRD.H - 2.5); z = (Math.random() - 0.5) * 2 * (HRD.H - 2.5); if (Math.hypot(x, z) > 3 && up.every(id => { const p = hrdOf(id); return !p || Math.hypot(p.x - x, p.z - z) > 4.5; })) break; }
      h.crates.push({ id: h.crN, ty, x: +x.toFixed(1), z: +z.toFixed(1), ttl: HRD.CR_TTL }); hrdEv({ t: 'hre', k: 'cr', ty });
    }
    for (const c of h.crates.slice()) {
      c.ttl -= dt; let by = null; for (const id of up) { if (h.grab[id]) continue; const p = hrdOf(id); if (p && Math.hypot(p.x - c.x, p.z - c.z) < HRD.CR_R) { by = id; break; } }
      if (!by && c.ttl > 0) continue; h.crates.splice(h.crates.indexOf(c), 1);
      if (by) { if (c.ty === 'med') for (const id of hrdUp(G)) h.hp[id] = Math.min(h.mx[id], h.hp[id] + 40); hrdEv({ t: 'hre', k: 'cp', ty: c.ty, by, x: c.x, z: c.z }); }
    }
  }
  function hrdTurrets(dt) { // 炮塔：每台手机自己画弹道，房主才真的扣血
    const h = hrd; if (h.ph !== 'fight') return;
    for (const t of h.tur) {
      t.ft = (t.ft || 0) - dt; t.fl = Math.max(0, (t.fl || 0) - dt); if (t.ft > 0) continue;
      let best = null, bd = HRD.TUR_R; for (const e of h.en.values()) { if (e.gone || e.hp <= 0) continue; const d = Math.hypot(e.x - t.x, e.z - t.z); if (d < bd) { bd = d; best = e; } }
      if (!best) { t.ft = 0.2; continue; }
      t.ft = 1 / HRD.TUR_RATE; t.a = Math.atan2(best.z - t.z, best.x - t.x); t.fl = 0.06; hrdTracer(t.x + Math.cos(t.a) * 0.6, t.z + Math.sin(t.a) * 0.6, best.x, best.z, 0);
      if (role === 'host') hrdHostDmg(t.by, best, HRD.TUR_D * (1 + 0.15 * (h.wave - 1))); else best.fl = 0.08;
    }
  }
  // ── 电脑队友（房主的手机算）：救人 > 捡补给 > 修门 > 站岗；怪贴太近会躲 ──
  function hrdBotGoal(G, id, b, bl) {
    const h = hrd, H = HRD.H, taken = (k, v) => bl.some(([oid, o]) => oid !== id && !h.down[oid] && o.goal && o.goal.k === k && o.goal.v === v); let best = null, bd = 1e9;
    for (const tid of G.ids) { if (!h.down[tid] || tid === id || taken('r', tid)) continue; const p = hrdOf(tid); if (!p) continue; const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < bd) { bd = d; best = { k: 'r', v: tid, x: p.x, z: p.z, stop: 1.5 }; } }
    if (best) return best;
    for (const tid of G.ids) { if (!h.grab[tid] || tid === id || h.down[tid]) continue; const p = hrdOf(tid); if (!p) continue; const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < bd) { bd = d; best = { k: 'h', v: tid, x: p.x, z: p.z, stop: 5 }; } } // 队友被抓：过去帮忙打
    if (best) return best;
    for (const c of h.crates) { const d = Math.hypot(c.x - b.x, c.z - b.z); if (d < 11 && d < bd && !taken('c', c.id)) { bd = d; best = { k: 'c', v: c.id, x: c.x, z: c.z, stop: 0.1 }; } }
    if (best) return best;
    const thr = [0, 0, 0, 0], atg = [0, 0, 0, 0]; for (const e of h.en.values()) { if (e.st >= 2) continue; thr[e.gate]++; const g = HRD_GD[e.gate]; if (e.x * g[0] + e.z * g[1] - H < 7) atg[e.gate]++; }
    for (let i = 0; i < 4; i++) {
      const mine = b.goal && b.goal.k === 'g' && b.goal.v === i; if (!(h.gates[i] < HRD.GATE * 0.55 || (mine && h.gates[i] < HRD.GATE - 1)) || atg[i] > (h.gates[i] <= 0 ? 0 : 2) || taken('g', i)) continue;
      const g = HRD_GD[i], d = Math.hypot(g[0] * H - b.x, g[1] * H - b.z); if (d < bd) { bd = d; best = { k: 'g', v: i, x: g[0] * (H - 1.3), z: g[1] * (H - 1.3), stop: 0.6 }; }
    }
    if (best) return best;
    const order = [0, 1, 2, 3].sort((p, q) => thr[q] - thr[p] || p - q), tot = thr[0] + thr[1] + thr[2] + thr[3]; // 站岗：怪最多的那两个门
    if (!tot) { const a = b.bo * 2.1 + 0.6; return { k: 'p', v: -1, x: Math.cos(a) * 4.5, z: Math.sin(a) * 4.5, stop: 0.6 }; }
    const gi = thr[order[b.bo % 2]] > 0 ? order[b.bo % 2] : order[0], g = HRD_GD[gi], off = ((b.bo % 3) - 1) * 1.9;
    return { k: 'p', v: gi, x: g[0] * (H - 4.6) - g[1] * off, z: g[1] * (H - 4.6) + g[0] * off, stop: 0.6 };
  }
  function hrdBots(G, dt) {
    const h = hrd, fight = h.ph === 'fight', bl = Object.entries(h.bots);
    for (const [id, b] of bl) {
      b.ft = Math.max(0, b.ft - dt); b.fl = Math.max(0, b.fl - dt); b.mv = 0; b.act = ''; b.f = 0;
      if (h.down[id]) continue;
      if (h.grab[id]) { const e = h.en.get(h.grab[id]); if (e) hrdHostDmg(id, e, 8 * dt); continue; } // 被抓：慢慢挣脱（要人帮）
      b.th -= dt; if (b.th <= 0) { b.th = 0.3 + Math.random() * 0.25; b.goal = hrdBotGoal(G, id, b, bl); }
      const gl = b.goal; let near = null, nd = 2.4;
      for (const e of h.en.values()) { if (e.st < 2) continue; const d = Math.hypot(e.x - b.x, e.z - b.z) - HRD_T[e.k].r; if (d < nd) { nd = d; near = e; } }
      const dx = gl ? gl.x - b.x : 0, dz = gl ? gl.z - b.z : 0, L = Math.hypot(dx, dz); let mvx = 0, mvz = 0;
      if (gl && L > gl.stop) { mvx = dx / L; mvz = dz / L; }
      if (near && !(gl && gl.k === 'r' && nd > 1.1)) { const ex = b.x - near.x, ez = b.z - near.z, el = Math.hypot(ex, ez) || 1, sd = b.bo % 2 ? 0.6 : -0.6; mvx = mvx * 0.3 + ex / el - ez / el * sd; mvz = mvz * 0.3 + ez / el + ex / el * sd; } // 躲：往后退，带一点绕圈
      const ml = Math.hypot(mvx, mvz);
      if (ml > 0.05) { const sp = HRD.SPD * 0.92; b.x += mvx / ml * sp * dt; b.z += mvz / ml * sp * dt; b.mv = 1; b.walk += dt; hrdClamp(b); }
      if (gl && (gl.k === 'r' || gl.k === 'g') && L <= HRD.ACT_R && !(near && nd < 1.1)) { b.act = gl.k + gl.v; b.a = Math.atan2(dz, dx); continue; } // 按住救人 / 修门：这时候不开枪
      if (!fight) { if (ml > 0.05) b.a = Math.atan2(mvz, mvx); continue; }
      const e = hrdAuto(b, HRD.RANGE, id);
      if (e) { b.a = Math.atan2(e.z - b.z, e.x - b.x); b.f = 1; if (b.ft <= 0) { b.ft = 1 / (HRD.RATE * HRD.BOT_RATE * b.up.rate); hrdShoot(id, b, b.a, HRD.DMG * b.up.dmg * HRD.BOT_K, b.up.pierce, b.up.multi); } }
      else if (ml > 0.05) b.a = Math.atan2(mvz, mvx);
      b.nt -= dt; if (b.nt <= 0) { b.nt = 4; const c = hrdCluster(b, 10, HRD.NADE_R); if (c && c[2] >= 5) { b.nt = 14 + Math.random() * 8; hrdNadeAdd(id, b.x, b.z, c[0], c[1], HRD.NADE_R); hrdNow({ t: 'hrg', id, x0: +b.x.toFixed(1), z0: +b.z.toFixed(1), x: +c[0].toFixed(1), z: +c[1].toFixed(1), r: HRD.NADE_R }); } }
    }
  }
  function hrdSnap(G) { // 房主的快照：怪、每个人的血、门、补给箱、炮塔、电脑队友
    const h = hrd, e = [], r = v => Math.round(v * 10);
    for (const x of h.en.values()) e.push(x.id, x.k, r(x.x), r(x.z), Math.ceil(x.hp), x.st);
    const m = { t: 'hrs', w: h.wave, ph: HRD_PH.indexOf(h.ph), pt: r(Math.max(0, h.pt)), l: h.left, e,
      p: G.ids.map(id => [Math.ceil(h.hp[id]), h.mx[id], h.down[id] ? 1 : 0, Math.round((h.rev[id] || 0) * 100), h.grab[id] || 0]), g: h.gates.map(v => Math.ceil(v)),
      c: h.crates.flatMap(c => [c.id, HRD_CK.indexOf(c.ty), r(c.x), r(c.z)]), u: h.tur.flatMap(t => [r(t.x), r(t.z)]),
      b: Object.entries(h.bots).map(([id, b]) => [G.ids.indexOf(id), r(b.x), r(b.z), Math.round(b.a * 100), b.f ? 1 : 0, b.act ? 1 : 0]) };
    if (performance.now() - (h.stT || 0) > 2000) { h.stT = performance.now(); m.s = G.ids.map(id => { const s = hrdStatOf(id); return [s.k, Math.round(s.d), s.r, Math.round(s.g), s.dn]; }); } // 打倒几只：两秒给大家一次，房主走了新房主才接得到
    if (h.slam) m.sl = [r(h.slam.x), r(h.slam.z), r(h.slam.r), Math.round(h.slam.p * 100)];
    return m;
  }
  function hrdEnd(G, win) { // 结束：全倒 = 输；最后一波清完 = 赢。打倒 / 伤害 / 救人 / 修门 → MVP
    const h = hrd; if (h.ended) return; h.ended = 1; hrdPhase('end', h.wave); h.endWin = win ? 1 : 0;
    const wave = h.wave, stat = {}; G.ids.forEach(id => { const s = hrdStatOf(id); stat[id] = [s.k, Math.round(s.d), s.r, Math.round(s.g), s.dn]; });
    const sc = id => stat[id][0] + stat[id][1] / 40 + stat[id][2] * 6 + stat[id][3] / 30, rank = G.ids.slice().sort((a, b) => sc(b) - sc(a)), seed = G.seed;
    setTimeout(() => hrdSave(st => {
      const g = st.g; if (!g || st.game !== 'horde' || g.ph !== 'play' || g.seed !== seed) return false;
      g.ph = 'over'; g.win = win ? 1 : 0; g.wave = wave; g.stat = stat; g.rank = rank; g.mvp = rank[0] || null;
      const hum = g.ids.filter(id => !isBot(id)); if (win) awardTeam(st, hum); else stampRes(st, Object.fromEntries(hum.map(id => [id, 0]))); // 赢：全队拿分；输：只记有玩
    }, 1), win ? 1300 : 1700);
  }
  function hrdHostInit(G, take) { // 房主的东西；take = 半路接手当房主（这一波重来）
    const h = hrd; Object.assign(h, { queue: [], spT: 0, spI: 6, pk: 0, pkN: 4, pgN: 1, pg: 0, pgs: [0], nid: 1, crT: 8, crN: 0, picked: {}, wt: 0, hk: 1, wg: [0], gw: [0, 0, 0, 0], dk: [0.7, 1, 1.35][G.diff] || 1 });
    if (!take) return; h.en.clear(); h.slam = null; h.grab = {}; h.ph = 'pre'; h.pt = 3; h.wave = Math.max(0, h.wave - 1); let bo = 0;
    for (const id of G.ids) if (isBot(id) && !h.bots[id]) { const p = h.pos[id] || hrdBody(0, 3); delete h.pos[id]; h.bots[id] = { ...p, tx: null, up: p.up || { rate: 1, dmg: 1, pierce: 0, multi: 0 }, th: 0.2, goal: null, bo: bo++, nt: 12 }; }
  }
  function hrdHostOff() { // 我不再是房主：电脑队友改成听新房主的，下次再当房主就重新接手
    const h = hrd; h.queue = null; h.ended = 0; for (const id in h.bots) { h.pos[id] = { ...h.bots[id], tx: null }; delete h.bots[id]; }
  }
  function hrdHost(G, dt, now) {
    const h = hrd;
    if (h.ph === 'pre') { h.pt -= dt; if (h.pt <= 0) hrdWaveGo(G, h.wave + 1); }
    else if (h.ph === 'shop') { h.pt -= dt; if (G.ids.every(id => isBot(id) || !isOn(id) || h.picked[id])) h.pt = Math.min(h.pt, 1.2); if (h.pt <= 0) hrdWaveGo(G, h.wave + 1); }
    else if (h.ph === 'fight') {
      h.wt += dt; if (!h.frozen) h.spT -= dt; let n = 0; // h.frozen：测试用，先不出怪、这一波也不结束
      while (!h.frozen && h.queue.length && h.spT <= 0 && h.en.size < HRD.CAP && n++ < 3) {
        if (h.pk <= 0) { const u = shuffle([...new Set(h.wg)]); if (Math.random() < 0.5) { u.splice(u.indexOf(h.wg[0]), 1); u.unshift(h.wg[0]); } h.pgs = u.slice(0, h.pgN); h.pk = h.pkN * h.pgs.length; } // 新的一群：挑这次冲哪几个门
        h.pg = h.pgs[h.pk % h.pgs.length]; hrdSpawn(G, h.queue.shift()); h.spT += --h.pk <= 0 ? h.spI : 0.1;
      }
      h.spT = Math.max(h.spT, -0.3); if (!h.frozen && !h.en.size && h.queue.length && h.pk <= 0) h.spT = Math.min(h.spT, 1.2); // 场上清空了：下一群马上来
      hrdSim(G, dt); hrdCrates(G, dt); h.left = h.queue.length + h.en.size;
      if (!h.frozen && !h.queue.length && !h.en.size && !h.ended) { if (h.wave >= G.n) hrdEnd(G, 1); else hrdShopGo(G); }
    }
    if (h.ph !== 'end') { if (!h.botsOff) hrdBots(G, dt); else for (const b of Object.values(h.bots)) { b.act = ''; b.f = 0; b.mv = 0; } hrdActs(G, dt); } // h.botsOff：测试用，电脑队友不动
    for (let i = 0; i < 4; i++) h.gfl[i] = Math.max(0, h.gfl[i] - dt);
    if (!hrdLocal(G) && now - h.snap > HRD.SNAP) { h.snap = now; bcast(hrdSnap(G)); }
  }
  // ── 大家：波数 / 阶段变了、房主的事件、快照 ──
  function hrdPhase(ph, w) {
    const h = hrd, G = hrdG(), old = h.ph, ow = h.wave; h.ph = ph; h.wave = w; if (!G) return;
    if (ph === 'fight' && (old !== 'fight' || w !== ow)) { hrdShopClose(); const boss = hrdBossW(G.n, w); hrdSay(boss ? `👹 第 ${w} 波：夜王来了！` : w === G.n ? '最后一波！顶住！' : `第 ${w} 波`, 'big'); boss ? sfx.boom() : sfx.go(); fx.vib(boss ? [60, 40, 120] : 40); }
    if (ph === 'shop' && old !== 'shop') { h.en.clear(); h.slam = null; hrdShopOpen(); hrdSay(`第 ${w} 波守住了！`, 'ok'); sfx.win(); }
    if (ph === 'end' && old !== 'end') hrdShopClose();
  }
  function hrdOnEv(m) {
    const h = hrd, G = hrdG(); if (!h || !G) return; const nm = id => esc(hrdName(id));
    if (m.k === 'ex') hrdBoomFx(m.x, m.z, m.r);
    else if (m.k === 'sl') hrdBoomFx(m.x, m.z, m.r, 1);
    else if (m.k === 'dn') { hrdSay(m.id === me.id ? '💀 你倒下了！喊队友来救' : `💀 ${nm(m.id)} 倒下了！快去救`, 'bad'); sfx.die(); if (m.id === me.id) fx.vib(300); }
    else if (m.k === 'rv') { hrdSay(`➕ ${nm(m.by)} 把 ${nm(m.id)} 救起来了`, 'ok'); sfx.ok(); }
    else if (m.k === 'gb') { hrdSay(m.id === me.id ? '🆘 你被抓住了！狂点 💢 挣脱' : `🆘 ${nm(m.id)} 被抓住了！打那只粉红的`, 'bad'); sfx.err(); if (m.id === me.id) fx.vib([80, 40, 80]); }
    else if (m.k === 'gt') { hrdSay(`💥 ${HRD_GN[m.i]} 破了！`, 'bad'); sfx.boom(); h.shake = Math.max(h.shake, 0.4); h.gfl[m.i] = 0.3; }
    else if (m.k === 'gl') { hrdSay(`⚠️ ${HRD_GN[m.i]} 快破了，去按住 🔧 修`, 'bad'); sfx.tick(); }
    else if (m.k === 'cr') { const C = HRD_CR[m.ty]; if (C) hrdSay(`📦 ${C[0]} ${C[1]}掉下来了，快去捡`, ''); sfx.pop(); }
    else if (m.k === 'cp') { const C = HRD_CR[m.ty]; if (!C) return; if (m.ty === 'ammo') h.ammo = Math.min(h.amax, h.ammo + 90); if (m.ty === 'nade') h.nade = Math.min(6, h.nade + 1); hrdSay(`${C[0]} ${nm(m.by)} 捡到${C[1]}：${C[2]}`, 'ok'); hrdPart(m.x, 0.6, m.z, 10, '#ffe08a', 5); sfx.ok(); if (m.by === me.id) fx.vib(20); }
    else if (m.k === 'bk') { hrdSay('👑 夜王倒了！', 'ok'); sfx.big(); }
  }
  function hrdOnSnap(G, m) { // 不是房主：照房主的快照更新
    const h = hrd, now = performance.now(), E = m.e || [], seen = new Set(); h.snapAt = now;
    const ph = HRD_PH[m.ph] || 'pre'; if (ph !== h.ph || m.w !== h.wave) hrdPhase(ph, m.w);
    h.pt = m.pt / 10; h.left = m.l;
    for (let i = 0; i < E.length; i += 6) {
      const id = E[i], x = E[i + 2] / 10, z = E[i + 3] / 10, hp = E[i + 4]; seen.add(id); let e = h.en.get(id);
      if (!e) { e = { id, k: E[i + 1], x, z, tx: null, hp, mx: hp, st: E[i + 5], fl: 0, fa: Math.atan2(-z, -x) }; h.en.set(id, e); }
      else { if (hp < e.hp) e.fl = Math.max(e.fl, 0.08); e.hp = hp; e.mx = Math.max(e.mx, hp); e.st = E[i + 5]; }
      hrdNet(e, x, z);
      if (e.gone && now - e.gone > 1300) { e.gone = 0; e.php = null; } if (e.php != null && now - e.pt > 900) e.php = null; // 房主说它还活着：放回来
    }
    for (const [id, e] of h.en) if (!seen.has(id)) { if (!e.gone) hrdDeathFx(e); h.en.delete(id); }
    (m.p || []).forEach((r, i) => {
      const id = G.ids[i]; if (!id) return; const was = h.hp[id];
      if (id === me.id && r[0] < was && !r[2]) hrdOuch(was - r[0] > 4 ? 1 : 0.3);
      h.hp[id] = r[0]; h.mx[id] = r[1]; if (r[2]) h.down[id] = 1; else delete h.down[id]; h.rev[id] = r[3] / 100; if (r[4]) h.grab[id] = r[4]; else delete h.grab[id];
    });
    (m.s || []).forEach((s, i) => { if (G.ids[i]) h.stat[G.ids[i]] = { k: s[0], d: s[1], r: s[2], g: s[3], dn: s[4] }; });
    (m.g || []).forEach((v, i) => { if (v < h.gates[i]) h.gfl[i] = 0.15; h.gates[i] = v; });
    const C = m.c || []; h.crates = []; for (let i = 0; i < C.length; i += 4) h.crates.push({ id: C[i], ty: HRD_CK[C[i + 1]], x: C[i + 2] / 10, z: C[i + 3] / 10 });
    const U = m.u || []; if (U.length / 2 !== h.tur.length) { h.tur = []; for (let i = 0; i < U.length; i += 2) h.tur.push({ x: U[i] / 10, z: U[i + 1] / 10, ft: 0, a: 0 }); }
    for (const r of m.b || []) { const id = G.ids[r[0]]; if (!id || id === me.id) continue; const p = h.pos[id] || (h.pos[id] = { ...hrdBody(r[1] / 10, r[2] / 10), tx: null }); hrdNet(p, r[1] / 10, r[2] / 10); p.a = r[3] / 100; p.f = r[4]; p.act = r[5] ? 'x' : ''; }
    h.slam = m.sl ? { x: m.sl[0] / 10, z: m.sl[1] / 10, r: m.sl[2] / 10, p: m.sl[3] / 100 } : null;
  }
  // ── 升级（每波中间 3 选 1）──
  function hrdShopOpen() {
    const h = hrd; if (!h.inG) return; const u = h.up, ok = k => !(k === 'multi' && u.multi >= 2) && !(k === 'pierce' && u.pierce >= 3) && !(k === 'spd' && u.spd > 1.5) && !(k === 'fix' && u.fix >= 4);
    h.shop = { opts: shuffle(Object.keys(HRD_UP).filter(ok)).slice(0, 3), pick: null }; h.shopH = null;
  }
  function hrdShopClose() { const h = hrd; if (h.shop && !h.shop.pick) hrdPickUp(h.shop.opts[0], 1); h.shop = null; h.shopH = null; } // 没选：帮你选第一个
  function hrdPickUp(k, auto) {
    const h = hrd, G = hrdG(), u = h.up; if (!G || !h.shop || h.shop.pick || !h.shop.opts.includes(k)) return false; h.shop.pick = k; h.shopH = null;
    if (k === 'rate') u.rate *= 1.25; if (k === 'dmg') u.dmg *= 1.25; if (k === 'spd') u.spd *= 1.15; if (k === 'fix') u.fix *= 2; if (k === 'pierce') u.pierce++; if (k === 'multi') u.multi++;
    if (k === 'nade') { h.nade = Math.min(8, h.nade + 2); u.nr *= 1.25; } if (k === 'ammo') { h.amax += 100; h.ammo = Math.min(h.amax, h.ammo + 150); }
    const m = h.me; if (role === 'host') hrdHostPick(G, me.id, k, m.x, m.z); else hrdNow({ t: 'hru', id: me.id, k, x: +m.x.toFixed(1), z: +m.z.toFixed(1) });
    if (!auto) { sfx.ok(); fx.vib(20); } return true;
  }
  // ── 我的动作 ──
  function hrdCluster(b, range, r) { // 手雷丢哪里：附近怪最多的那一堆
    let best = null, bn = 0;
    for (const e of hrd.en.values()) { if (e.gone || e.hp <= 0 || Math.hypot(e.x - b.x, e.z - b.z) > range) continue; let n = 0; for (const o of hrd.en.values()) if (!o.gone && o.hp > 0 && Math.hypot(o.x - e.x, o.z - e.z) < r) n += o.k === 5 ? 4 : o.k === 2 ? 2 : 1; if (n > bn) { bn = n; best = e; } }
    return best ? [best.x, best.z, bn] : null;
  }
  function hrdNadeAdd(by, x0, z0, x, z, r) { const h = hrd; if (h.nades.length < 8) h.nades.push({ by, x0: +x0, z0: +z0, x: +x, z: +z, r: clamp(+r || HRD.NADE_R, 2, 9), t: 0 }); }
  function hrdThrow() {
    const h = hrd, G = hrdG(), m = h.me; if (!G || h.ph !== 'fight' || h.nade <= 0 || h.down[me.id] || h.grab[me.id] || h.ncd > 0) return false;
    let x, z; const r = +(HRD.NADE_R * h.up.nr).toFixed(1), c = !h.aim && hrdCluster(m, 10.5, r);
    if (h.aim) { x = m.x + h.aim.x * 7.5; z = m.z + h.aim.y * 7.5; } else if (c) { x = c[0]; z = c[1]; } else { x = m.x + Math.cos(m.a) * 6; z = m.z + Math.sin(m.a) * 6; }
    h.nade--; h.ncd = 0.6; hrdNadeAdd(me.id, m.x, m.z, x, z, r); hrdNow({ t: 'hrg', id: me.id, x0: +m.x.toFixed(1), z0: +m.z.toFixed(1), x: +x.toFixed(1), z: +z.toFixed(1), r }); sfx.whoosh(); return true;
  }
  function hrdDash() {
    const h = hrd, m = h.me; if (!hrdG() || h.down[me.id] || h.grab[me.id] || m.dcd > 0 || h.ph === 'end') return false;
    let dx = Math.cos(m.a), dz = Math.sin(m.a); if (h.mvd) { dx = h.mvd[0]; dz = h.mvd[1]; }
    m.dash = HRD.DASH_T; m.dvx = dx; m.dvz = dz; m.dcd = HRD.DASH_CD; sfx.whoosh(); hrdPart(m.x, 0.3, m.z, 5, '#cfc8bb', 3); return true;
  }
  function hrdActTarget(G) { // ✋ 现在可以对谁做什么：倒下的队友（先）/ 坏掉的门
    const h = hrd, m = h.me; let best = null, bd = HRD.ACT_R;
    for (const id of G.ids) { if (id === me.id || !h.down[id]) continue; const p = hrdOf(id); if (!p) continue; const d = Math.hypot(p.x - m.x, p.z - m.z); if (d < bd) { bd = d; best = { k: 'r', id }; } }
    if (best) return best; bd = HRD.ACT_R + 1.6;
    HRD_GD.forEach((g, i) => { if (h.gates[i] >= HRD.GATE - 1) return; const d = Math.hypot(g[0] * HRD.H - m.x, g[1] * HRD.H - m.z); if (d < bd) { bd = d; best = { k: 'g', i }; } });
    return best;
  }
  function hrdStruggle() { // 被抓住：狂点挣脱（一下 10 滴血）
    const h = hrd, gid = h.grab[me.id]; if (!gid) return false; const e = h.en.get(gid); sfx.tap(); fx.vib(15); h.shake = Math.max(h.shake, 0.15);
    if (role === 'host') { if (e) hrdHostDmg(me.id, e, HRD.TAP); } else { h.tap++; if (e) e.fl = 0.09; } return true;
  }
  function hrdMe(G, dt, now) {
    const h = hrd, m = h.me, id = me.id, u = h.up, down = !!h.down[id], grabbed = !!h.grab[id], free = !down && !grabbed && h.ph !== 'end';
    m.ft = Math.max(0, m.ft - dt); m.dcd = Math.max(0, m.dcd - dt); m.fl = Math.max(0, m.fl - dt); h.ncd = Math.max(0, (h.ncd || 0) - dt); m.mv = 0; m.act = ''; m.fx = u.fix; h.mvd = null;
    const kd = h.keys; let jx = (kd.d ? 1 : 0) - (kd.a ? 1 : 0), jy = (kd.s ? 1 : 0) - (kd.w ? 1 : 0); if (h.joy) { jx = h.joy.x; jy = h.joy.y; }
    let mag = Math.hypot(jx, jy); if (mag > 1) { jx /= mag; jy /= mag; mag = 1; }
    if (mag > 0.12) h.mvd = [jx / mag, jy / mag];
    if (free) {
      if (m.dash > 0) { m.dash -= dt; m.x += m.dvx * HRD.DASH_V * dt; m.z += m.dvz * HRD.DASH_V * dt; m.mv = 1; }
      else if (mag > 0.12) { const sp = HRD.SPD * u.spd * Math.min(1, mag * 1.2); m.x += jx / mag * sp * dt; m.z += jy / mag * sp * dt; m.walk += dt * mag; m.mv = mag; }
      hrdClamp(m);
    }
    h.actT = free ? hrdActTarget(G) : null;
    if (free && h.hold && h.actT) { m.act = h.actT.k + (h.actT.k === 'r' ? h.actT.id : h.actT.i); const q = h.actT.k === 'r' ? hrdOf(h.actT.id) : { x: HRD_GD[h.actT.i][0] * HRD.H, z: HRD_GD[h.actT.i][1] * HRD.H }; if (q) m.a = Math.atan2(q.z - m.z, q.x - m.x); }
    else if (free) { // 瞄准 + 开枪：按住 ✋ 的时候不开枪
      let ang = null, tgt = null;
      if (h.aim) { ang = Math.atan2(h.aim.y, h.aim.x); tgt = hrdAimPick(m, ang); if (tgt) ang = Math.atan2(tgt.z - m.z, tgt.x - m.x); }
      else { tgt = hrdAuto(m, HRD.RANGE, id); if (tgt) ang = Math.atan2(tgt.z - m.z, tgt.x - m.x); }
      if (ang != null) { m.a = ang; if (h.ph === 'fight' && m.ft <= 0) { const empty = h.ammo <= 0; m.ft = 1 / (HRD.RATE * u.rate * (empty ? 0.4 : 1)); if (!empty) h.ammo--; hrdShoot(id, m, ang, HRD.DMG * u.dmg * (empty ? 0.6 : 1), u.pierce, u.multi); } }
      else if (h.mvd) m.a = Math.atan2(h.mvd[1], h.mvd[0]);
    }
    m.f = now - m.lf < 300 ? 1 : 0;
    if (role !== 'host') { h.hqT += dt; if (h.hqT > 0.12 && (h.tap || Object.keys(h.hq).length)) { h.hqT = 0; const msg = { t: 'hrh', id, h: Object.entries(h.hq).map(([k, d]) => [+k, Math.round(d)]) }; if (h.tap) msg.s = h.tap; h.hq = {}; h.tap = 0; hrdSend(msg); } }
    if (now - h.sent > HRD.SEND) { h.sent = now; hrdSend({ t: 'hrm', id, x: +m.x.toFixed(2), z: +m.z.toFixed(2), a: +m.a.toFixed(2), ...(m.f ? { f: 1 } : {}), ...(m.act ? { ac: m.act } : {}), ...(u.fix > 1 ? { fx: u.fix } : {}) }); }
  }
  // ── 每一格 ──
  function hrdFrame() {
    const G = hrdG(), h = hrd; if (!G || !h) return;
    const now = performance.now(), raw = Math.min(0.25, (now - h.last) / 1000), dt = Math.min(0.05, raw); h.last = now;
    if (G.ph === 'over') { if (!h.overDrawn) { h.overDrawn = 1; hrdDraw(G, 0, raw); hrdHud(G); } return; }
    for (let r = h.fast || 1; r > 0 && hrd === h; r--) hrdStep(G, dt, now);
    hrdDraw(G, dt, raw);
    if (now - h.hud > 100) { h.hud = now; hrdHud(G); }
  }
  function hrdStep(G, dt, now) {
    const h = hrd;
    if (role === 'host' && !h.queue) hrdHostInit(G, true); // 半路变成房主
    else if (role !== 'host' && h.queue) hrdHostOff();
    if (h.inG) hrdMe(G, dt, now);
    if (h.ph !== 'end') rel.put('horde:' + h.key, () => ({ my: { up: h.up, ammo: h.ammo, amax: h.amax, nade: h.nade, stat: h.stat }, h: { hp: h.hp, mx: h.mx, down: h.down, gates: h.gates, tur: h.tur }, bu: Object.fromEntries(Object.entries(h.bots).map(([id, b]) => [id, b.up])) }));
    if (role === 'host') hrdHost(G, dt, now);
    else { if (h.ph === 'pre' || h.ph === 'shop') h.pt = Math.max(0, h.pt - dt); for (const e of h.en.values()) { hrdGlide(e, dt, now); e.fl = Math.max(0, e.fl - dt); } }
    for (const [id, p] of Object.entries(h.pos)) { // 别人：顺顺地追 + 假的弹道（只是画）
      hrdGlide(p, dt, now); p.fl = Math.max(0, p.fl - dt); p.walk += p.mv ? dt : 0; p.ft = Math.max(0, p.ft - dt);
      if (p.f && !p.ft && h.ph === 'fight' && !h.down[id]) { p.ft = 0.2; const hits = hrdRayHits(p, p.a), end = hits.length ? hits[0][0] + 0.2 : HRD.RANGE; if (hits.length) hits[0][1].fl = 0.08; hrdTracer(p.x + Math.cos(p.a) * 0.75, p.z + Math.sin(p.a) * 0.75, p.x + Math.cos(p.a) * end, p.z + Math.sin(p.a) * end, 0); p.fl = 0.06; h.shN = (h.shN || 0) + 1; if (h.shN % 4 === 0) sfx.shoot(); }
    }
    if (role === 'host') for (const e of h.en.values()) e.fl = Math.max(0, e.fl - dt);
    hrdTurrets(dt);
    for (const n of h.nades) { n.t += dt; if (n.t >= HRD.NADE_T) { n.done = 1; hrdBoomFx(n.x, n.z, n.r); if (role === 'host') hrdBlast(n.x, n.z, n.r, HRD.NADE_D * (1 + 0.15 * (h.wave - 1)), n.by, 0, true); } } h.nades = h.nades.filter(n => !n.done);
    for (const t of h.tr) t.t += dt; h.tr = h.tr.filter(t => t.t < 0.08);
    for (const p of h.parts) { p.t += dt; p.vy -= 16 * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt; } h.parts = h.parts.filter(p => p.t < p.T);
    for (const b of h.booms) b.t += dt; h.booms = h.booms.filter(b => b.t < 0.45);
    for (const n of h.nums) n.t += dt; h.nums = h.nums.filter(n => n.t < 0.6);
    h.shake = Math.max(0, h.shake - dt * 2.2); h.hurt = Math.max(0, h.hurt - dt);
    if (h.ph === 'pre') { const n = Math.ceil(h.pt); if (n <= 3 && n >= 1 && fx.once('hrdc:' + h.key + ':' + h.wave + ':' + n)) sfx.tick(); }
  }
  // ── HUD（DOM，0.1 秒更新一次）──
  function hrdHud(G) {
    const cv = $('#hrdCv'); if (!cv) return; const h = hrd, id = me.id, inG = h.inG, over = G.ph === 'over', mx = h.mx[id] || HRD.HP, hp = Math.max(0, Math.ceil(h.hp[id] || 0)), down = !!h.down[id], grabbed = !!h.grab[id], m = h.me, now = performance.now();
    const set = (q, f) => { const e = $(q); if (e) f(e); }, txt = (q, s) => set(q, e => { if (e.textContent !== s) e.textContent = s; });
    cv.classList.toggle('out', !inG || over); cv.classList.toggle('flat', !h.r3); cv.classList.toggle('low', inG && !over && !down && hp / mx <= 0.35); cv.classList.toggle('hurt', h.hurt > 0.05 && !over);
    set('#hrdHpB', e => (e.style.width = clamp(hp / mx * 100, 0, 100) + '%')); txt('#hrdHpT', String(hp)); set('#hrdHpL', e => e.classList.toggle('low', hp / mx <= 0.35));
    set('#hrdAmmo', e => { const s = h.ammo > 0 ? String(h.ammo) : '没子弹'; if (e.textContent !== s) e.textContent = s; e.classList.toggle('out', h.ammo <= 0); }); txt('#hrdNadeC', String(h.nade));
    txt('#hrdWave', `第 ${Math.max(1, h.wave)} / ${G.n} 波`);
    txt('#hrdLeft', h.ph === 'fight' ? `还剩 ${h.left} 只` : h.ph === 'shop' ? `休息 ${Math.ceil(h.pt)} 秒` : h.ph === 'pre' ? '准备…' : h.endWin ? '守住了' : '结束');
    let boss = null; for (const e of h.en.values()) if (e.k === 5 && !e.gone) boss = e;
    set('#hrdBoss', e => e.classList.toggle('on', !!boss)); if (boss) set('#hrdBossB', e => (e.style.width = clamp((boss.php != null ? boss.php : boss.hp) / boss.mx * 100, 0, 100) + '%'));
    const T = h.actT, ac = grabbed ? ['💢', '狂点挣脱', 'sos'] : down ? ['💀', '等人来救', 'dim'] : T && T.k === 'r' ? ['➕', '按住救人', 'go'] : T && T.k === 'g' ? ['🔧', '按住修门', 'go'] : ['✋', '救人 / 修门', 'dim'];
    txt('#hrdActI', ac[0]); txt('#hrdActT', ac[1]); set('#hrdAct', e => { for (const c of ['sos', 'dim', 'go']) e.classList.toggle(c, c === ac[2]); e.classList.toggle('on', !!(h.hold && m.act)); });
    txt('#hrdNadeN', '×' + h.nade); set('#hrdNadeB', e => e.classList.toggle('no', h.nade <= 0)); set('#hrdDash', e => e.style.setProperty('--cd', (m.dcd / HRD.DASH_CD).toFixed(3)));
    if (h.says.some(s => now - s.t > (s.c === 'big' ? 2200 : 3600))) { h.says = h.says.filter(s => now - s.t <= (s.c === 'big' ? 2200 : 3600)); h.sayDirty = 1; }
    if (h.sayDirty) { h.sayDirty = 0; set('#hrdSay', e => (e.innerHTML = h.says.map(s => `<div class="${s.c}">${s.h}</div>`).join(''))); }
    let msg = '';
    if (over) msg = '';
    else if (h.ph === 'end') msg = h.endWin ? '<h5>🎉 守住了！</h5><p class="m">算一下谁最厉害…</p>' : '<h5>💀 全部人都倒了</h5><p class="m">营地失守…</p>';
    else if (role !== 'host' && now - (h.snapAt || h.t0) > 4000) msg = '<p class="m">等房主的手机…</p>';
    else if (h.ph === 'pre') msg = `<h4>${Math.max(1, Math.ceil(h.pt))}</h4><p>守住营地！怪会从 4 个门冲进来</p><p class="m">自动瞄准、自动开枪 · 走到门边按住 🔧 修 · 队友倒了按住 ➕ 救</p>`;
    else if (!inG) msg = '<p class="m">你在旁边看</p>';
    else if (down) msg = `<h5>你倒下了</h5><p>${h.rev[id] > 0.02 ? `有人在救你… ${Math.round(h.rev[id] * 100)}%` : '大声喊队友来救你！'}</p><p class="m">这一波打完也会站起来</p>`;
    else if (grabbed) msg = '<h5>🆘 被抓住了！</h5><p>狂点 💢 挣脱，或叫队友打它</p>';
    set('#hrdMsg', e => { if (h.msgH !== msg) { h.msgH = msg; e.innerHTML = msg; e.classList.toggle('on', !!msg); } });
    set('#hrdShop', e => { // 升级画面
      const sp = !over && h.ph === 'shop' && h.shop; let s = '';
      if (sp) s = `<h5>选一个升级</h5><p>${sp.pick ? '选好了，等其他人…' : '10 秒内选，没选会帮你选'}</p><div class="hrd-cards">${sp.opts.map(k => `<button class="hrd-card ${sp.pick === k ? 'on' : sp.pick ? 'off' : ''}" data-up="${k}"><span>${HRD_UP[k][0]}</span><div><b>${HRD_UP[k][1]}</b><small>${HRD_UP[k][2]}</small></div></button>`).join('')}</div><div class="hrd-tbar"><i id="hrdShopT"></i></div>`;
      if (h.shopH !== s) { h.shopH = s; e.innerHTML = s; e.classList.toggle('on', !!s); }
      if (sp) set('#hrdShopT', b => (b.style.width = clamp(h.pt / HRD.SHOP * 100, 0, 100) + '%'));
    });
    hrdMini(G);
  }
  function hrdMini(G) { // 小地图：营地、4 个门（绿 → 红，破了闪）、怪（红点）、队友、补给箱
    const c = $('#hrdMap'); if (!c) return; const h = hrd, W = c.clientWidth || 84, dpr = Math.min(2, window.devicePixelRatio || 1); if (c.width !== Math.round(W * dpr)) c.width = c.height = Math.round(W * dpr);
    const x = c.getContext('2d'), k = W / 44, X = v => W / 2 + v * k, H = HRD.H, now = performance.now(); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, W);
    x.fillStyle = 'rgba(90,74,54,.75)'; x.fillRect(X(-H), X(-H), 2 * H * k, 2 * H * k); x.strokeStyle = 'rgba(160,128,84,.9)'; x.lineWidth = 1; x.strokeRect(X(-H), X(-H), 2 * H * k, 2 * H * k);
    x.fillStyle = '#ffb84d'; x.beginPath(); x.arc(X(0), X(0), 2, 0, 7); x.fill();
    HRD_GD.forEach((g, i) => { const v = h.gates[i] / HRD.GATE, gx = X(g[0] * H), gz = X(g[1] * H), L = HRD.GW * k / 2 + 1; if (v <= 0 && Math.floor(now / 250) % 2) return; x.strokeStyle = v <= 0 ? '#ff3b3b' : v < 0.4 ? '#ff8a3c' : v < 0.99 ? '#e8d25a' : '#63d08f'; x.lineWidth = 3; x.beginPath(); x.moveTo(gx + g[1] * L, gz - g[0] * L); x.lineTo(gx - g[1] * L, gz + g[0] * L); x.stroke(); });
    for (const cr of h.crates) { x.fillStyle = '#ffe08a'; x.fillRect(X(cr.x) - 2.5, X(cr.z) - 2.5, 5, 5); }
    for (const e of h.en.values()) { if (e.gone) continue; x.fillStyle = e.k === 5 ? '#c08cff' : e.k === 3 ? '#ff6fa0' : '#ff5b4a'; x.beginPath(); x.arc(X(e.x), X(e.z), e.k === 5 ? 3.5 : e.k === 2 ? 2.4 : 1.5, 0, 7); x.fill(); }
    for (const id of G.ids) { const p = hrdOf(id); if (!p) continue; const mine = id === me.id, dn = h.down[id]; if (dn && Math.floor(now / 300) % 2) continue; x.fillStyle = dn ? '#ff3b3b' : mine ? '#ffe08a' : pcolor(id); x.beginPath(); x.arc(X(p.x), X(p.z), mine ? 3 : 2.4, 0, 7); x.fill(); if (mine) { x.strokeStyle = '#fff'; x.lineWidth = 1; x.stroke(); } }
  }
  // ── 画：3D 或 2D；名字 / 血条 / 字 / 箭头画在上面那层 2D ──
  function hrdDraw(G, dt, raw) {
    const h = hrd, cv = h.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (h.r3 && h.ph === 'fight' && raw > 0) { h.ema = (h.ema || 0.016) * 0.97 + raw * 0.03; if (h.ema > HRD.SLOW) hrd3Off(); } // 太卡（< 18 帧）就换 2D：顺比好看重要
    const sh = h.shake * 0.5, sx = (Math.random() - 0.5) * sh, sz = (Math.random() - 0.5) * sh, cx = (h.inG ? h.me.x : 0) + sx, cz = (h.inG ? h.me.z : 0) + sz; let P;
    gfxMkGo(h); if (h.r3) { P = hrd3Draw(G, dt, cx, cz); if (gfxWait(h.r3)) P = hrd2Draw(ctx, G, W, H, cx, cz); else ctx.clearRect(0, 0, W, H); if (!P) return; } else P = hrd2Draw(ctx, G, W, H, cx, cz);
    hrdOverlay(ctx, G, P, W, H);
  }
  function hrdOverlay(ctx, G, P, W, H) {
    const h = hrd, now = performance.now(), land = W > H && H < 560, top = land ? 82 : 100, bot = land ? H - 16 : H - 196; // 横屏：按钮只在两边
    const txt = (s, x, y, c, f) => { ctx.font = f || '700 11px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.78)'; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); };
    const bar = (x, y, w, v, c) => { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); ctx.fillStyle = c; ctx.fillRect(x - w / 2, y, w * clamp(v, 0, 1), 4); };
    const ring = (x, y, v, c) => { ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.stroke(); ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y, 17, -Math.PI / 2, -Math.PI / 2 + clamp(v, 0, 1) * 6.283); ctx.stroke(); };
    const arrow = (wx, wz, em, c) => { // 画面外面的东西：边上一个箭头
      const q = P(wx, 1, wz), off = q.z > 1 || q.x < 20 || q.x > W - 20 || q.y < top || q.y > bot; if (!off) return false;
      let dx = q.x - W / 2, dy = q.y - H / 2; if (q.z > 1) { dx = -dx; dy = -dy; } const L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, k = Math.min((W / 2 - 26) / Math.abs(ux || 1e-6), ((uy < 0 ? H / 2 - top - 14 : bot - H / 2 - 10)) / Math.abs(uy || 1e-6)), ax = W / 2 + ux * k; let ay = H / 2 + uy * k; if (land && ay > H - 150 && (ax < 130 || ax > W - 185)) ay = H - 155; // 不要画在摇杆 / 按钮下面
      ctx.fillStyle = 'rgba(11,9,8,.78)'; ctx.beginPath(); ctx.arc(ax, ay, 15, 0, 7); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(ax + ux * 22, ay + uy * 22); ctx.lineTo(ax + ux * 14 - uy * 6, ay + uy * 14 + ux * 6); ctx.lineTo(ax + ux * 14 + uy * 6, ay + uy * 14 - ux * 6); ctx.closePath(); ctx.fill();
      ctx.font = '15px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(em, ax, ay + 1); return true;
    };
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    HRD_GD.forEach((g, i) => { // 门：坏了才显示血条；破了显示「破了」
      const v = h.gates[i] / HRD.GATE; if (v >= 0.995) return; const q = P(g[0] * HRD.H, 1.9, g[1] * HRD.H); if (q.z > 1) return;
      if (v <= 0) { if (!arrow(g[0] * HRD.H, g[1] * HRD.H, '💥', '#ff5b4a')) txt('💥 破了！按住 🔧 修', q.x, q.y, '#ffb4a8', '800 12px sans-serif'); } else { bar(q.x, q.y, 44, v, v < 0.4 ? '#ff7b6b' : '#e8d25a'); if (v < 0.4) arrow(g[0] * HRD.H, g[1] * HRD.H, '🔧', '#ff8a3c'); }
    });
    const gc = [0, 0, 0, 0]; for (const e of h.en.values()) { if (e.gone || (Math.abs(e.x) <= HRD.H && Math.abs(e.z) <= HRD.H)) continue; const gi = Math.abs(e.x) > Math.abs(e.z) ? (e.x > 0 ? 1 : 3) : e.z < 0 ? 0 : 2; if (Math.hypot(e.x - HRD_GD[gi][0] * HRD.H, e.z - HRD_GD[gi][1] * HRD.H) < 9) gc[gi]++; }
    HRD_GD.forEach((g, i) => { if (gc[i] >= 2 && h.gates[i] / HRD.GATE >= 0.4) arrow(g[0] * HRD.H, g[1] * HRD.H, String(gc[i]), '#ff5b4a'); }); // 画面外面的门有怪在冲：红箭头 + 几只
    for (const c of h.crates) { const C = HRD_CR[c.ty]; if (!C) continue; if (arrow(c.x, c.z, C[0], '#ffe08a')) continue; const q = P(c.x, 1.5 + Math.sin(now / 300 + c.id) * 0.15, c.z); ctx.font = '22px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(C[0], q.x, q.y); }
    for (const e of h.en.values()) { // 大只的怪：头上有血条
      if (e.gone || (e.k !== 2 && e.k !== 3)) continue; const T = HRD_T[e.k], q = P(e.x, T.y * 2 + 0.5, e.z); if (q.z > 1 || q.x < -30 || q.x > W + 30) continue;
      bar(q.x, q.y, e.k === 2 ? 36 : 28, (e.php != null ? e.php : e.hp) / e.mx, e.k === 3 ? '#ff6fa0' : '#c79bff');
    }
    for (const id of G.ids) {
      const p = hrdOf(id); if (!p) continue; const mine = id === me.id, dn = h.down[id], q = P(p.x, 2.1, p.z);
      if (dn && !mine && arrow(p.x, p.z, '💀', '#ff5b4a')) continue; if (h.grab[id] && !mine && arrow(p.x, p.z, '🆘', '#ff6fa0')) continue;
      if (q.z > 1 || q.x < -40 || q.x > W + 40) continue;
      if (!mine) { txt(pname(id).slice(0, 6), q.x, q.y - 8, dn ? '#ff9a8c' : '#fff'); if (!dn) bar(q.x, q.y, 34, h.hp[id] / (h.mx[id] || 100), h.hp[id] / (h.mx[id] || 100) > 0.35 ? '#8fe3a8' : '#ff7b6b'); }
      if (dn) { const f = P(p.x, 0.4, p.z); ring(f.x, f.y, h.rev[id] || 0, '#8fe3a8'); ctx.font = '17px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('💀', f.x, f.y + 1); if (!mine && !(h.rev[id] > 0.02)) txt('按住 ➕ 救', q.x, q.y + 6, '#ffe08a', '800 11px sans-serif'); }
      if (h.grab[id]) txt('🆘', q.x, q.y - (mine ? 4 : 24), '#fff', '18px sans-serif');
      const m = h.me; if (mine && h.hold && m.act && m.act[0] === 'g') { const gi = +m.act[1], gq = P(HRD_GD[gi][0] * HRD.H, 0.6, HRD_GD[gi][1] * HRD.H); ring(gq.x, gq.y, h.gates[gi] / HRD.GATE, '#ffe08a'); ctx.font = '15px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('🔧', gq.x, gq.y + 1); }
    }
    for (const n of h.nums) { const q = P(n.x, 1.6, n.z); if (q.z > 1) continue; ctx.globalAlpha = Math.max(0, 1 - n.t / 0.6); txt(String(n.txt), q.x, q.y - n.t * 46, n.c, `900 ${n.big ? 18 : 13}px sans-serif`); } ctx.globalAlpha = 1;
  }
  function hrd2Draw(ctx, G, W, H, cx, cz) { // 2D 俯视（3D 载不到 / 太卡）
    const h = hrd, s = clamp(Math.min(W, H) / 21, 13, 36), HH = HRD.H, now = performance.now() / 1000, X = x => W / 2 + (x - cx) * s, Y = z => H / 2 + (z - cz + (W < H ? -2.2 : 0.2)) * s, dot = (x, z, r) => { ctx.beginPath(); ctx.arc(X(x), Y(z), r * s, 0, 7); ctx.fill(); };
    ctx.fillStyle = '#0c1411'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#3f3427'; ctx.fillRect(X(-HH), Y(-HH), 2 * HH * s, 2 * HH * s);
    const gr = ctx.createRadialGradient(X(0), Y(0), 0, X(0), Y(0), 9 * s); gr.addColorStop(0, 'rgba(255,170,70,.5)'); gr.addColorStop(1, 'rgba(255,170,70,0)'); ctx.fillStyle = gr; ctx.fillRect(X(-9), Y(-9), 18 * s, 18 * s);
    ctx.fillStyle = '#ffb84d'; dot(0, 0, 0.6 + Math.sin(now * 9) * 0.06); ctx.fillStyle = '#fff1c2'; dot(0, 0, 0.3);
    ctx.lineCap = 'round'; ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = Math.max(2, 0.2 * s); ctx.beginPath();
    HRD_GD.forEach(g => [-1, 1].forEach(sg => { const a = sg * HRD.GW / 2, b = sg * HH, tx = -g[1], tz = g[0]; ctx.moveTo(X(g[0] * HH + tx * a), Y(g[1] * HH + tz * a)); ctx.lineTo(X(g[0] * HH + tx * b), Y(g[1] * HH + tz * b)); })); ctx.stroke();
    HRD_GD.forEach((g, i) => { const v = h.gates[i] / HRD.GATE; if (v <= 0) return; const a = HRD.GW / 2, tx = -g[1], tz = g[0]; ctx.strokeStyle = h.gfl[i] > 0 ? '#fff' : v < 0.4 ? '#c0573c' : '#b08a52'; ctx.lineWidth = Math.max(2, (0.15 + 0.3 * v) * s); ctx.beginPath(); ctx.moveTo(X(g[0] * HH - tx * a), Y(g[1] * HH - tz * a)); ctx.lineTo(X(g[0] * HH + tx * a), Y(g[1] * HH + tz * a)); ctx.stroke(); });
    if (h.slam) { ctx.fillStyle = `rgba(255,60,60,${0.18 + 0.3 * h.slam.p})`; dot(h.slam.x, h.slam.z, h.slam.r); ctx.fillStyle = 'rgba(255,60,60,.35)'; dot(h.slam.x, h.slam.z, h.slam.r * h.slam.p); }
    for (const c of h.crates) { ctx.fillStyle = '#8a6a42'; ctx.fillRect(X(c.x) - 0.5 * s, Y(c.z) - 0.5 * s, s, s); ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.strokeRect(X(c.x) - 0.5 * s, Y(c.z) - 0.5 * s, s, s); }
    for (const t of h.tur) { ctx.fillStyle = '#6f7880'; dot(t.x, t.z, 0.5); ctx.strokeStyle = '#cfd6dc'; ctx.lineWidth = Math.max(2, 0.16 * s); ctx.beginPath(); ctx.moveTo(X(t.x), Y(t.z)); ctx.lineTo(X(t.x + Math.cos(t.a || 0) * 0.9), Y(t.z + Math.sin(t.a || 0) * 0.9)); ctx.stroke(); }
    for (const e of h.en.values()) { // 怪：一颗球 + 两个眼睛
      if (e.gone) continue; const T = HRD_T[e.k], fa = e.fa || 0, pr = e.k === 4 ? 1 + Math.sin(now * 14 + e.id) * 0.1 : 1; if (X(e.x) < -40 || X(e.x) > W + 40 || Y(e.z) < -40 || Y(e.z) > H + 40) continue;
      ctx.fillStyle = e.fl > 0 ? '#fff' : T.c; dot(e.x, e.z, T.r * pr); ctx.fillStyle = T.ec; const ex = Math.cos(fa), ez = Math.sin(fa);
      for (const sd of [-1, 1]) dot(e.x + ex * T.r * 0.55 - ez * sd * T.r * 0.38, e.z + ez * T.r * 0.55 + ex * sd * T.r * 0.38, Math.max(0.09, T.r * 0.17));
    }
    for (const id of G.ids) { // 人
      const p = hrdOf(id); if (!p) continue; const mine = id === me.id, dn = h.down[id]; ctx.globalAlpha = dn ? 0.45 : 1;
      if (mine) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(p.x), Y(p.z), 0.72 * s, 0, 7); ctx.stroke(); }
      ctx.fillStyle = pcolor(id); dot(p.x, p.z, 0.45); if (!dn) { ctx.strokeStyle = p.fl > 0 ? '#fff3c4' : '#1c1814'; ctx.lineWidth = Math.max(3, 0.2 * s); ctx.beginPath(); ctx.moveTo(X(p.x + Math.cos(p.a) * 0.3), Y(p.z + Math.sin(p.a) * 0.3)); ctx.lineTo(X(p.x + Math.cos(p.a) * 0.95), Y(p.z + Math.sin(p.a) * 0.95)); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    ctx.lineWidth = 2; for (const t of h.tr) { ctx.globalAlpha = Math.max(0, 1 - t.t / 0.08); ctx.strokeStyle = t.mine ? '#fff3c4' : '#ffd08a'; ctx.beginPath(); ctx.moveTo(X(t.x0), Y(t.z0)); ctx.lineTo(X(t.x1), Y(t.z1)); ctx.stroke(); } ctx.globalAlpha = 1;
    for (const p of h.parts) { ctx.fillStyle = p.c; ctx.fillRect(X(p.x) - 2, Y(p.z) - p.y * s * 0.4 - 2, 4, 4); }
    for (const n of h.nades) { const k = n.t / HRD.NADE_T; ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(X(n.x0 + (n.x - n.x0) * k), Y(n.z0 + (n.z - n.z0) * k) - Math.sin(k * Math.PI) * 2.2 * s, 0.2 * s, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,120,80,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(n.x), Y(n.z), n.r * s, 0, 7); ctx.stroke(); }
    for (const b of h.booms) { const k = b.t / 0.45; ctx.globalAlpha = 1 - k; ctx.fillStyle = b.slam ? '#c9a8ff' : '#ffb24a'; dot(b.x, b.z, b.r * (0.4 + 0.6 * k)); } ctx.globalAlpha = 1;
    return (x, y, z) => ({ x: X(x), y: Y(z) - y * s * 0.45, z: 0 });
  }
  // ── 3D ──
  function hrd3Off() { const h = hrd; if (!h || !h.r3) return; try { h.r3.renderer.dispose(); h.r3.renderer.domElement.remove(); } catch {} h.r3 = null; h.no3d = 1; fx.toast('手机有点卡，换成 2D 画面（比较顺）'); }
  function hrd3Init() { if (hrd && !hrd.r3 && !hrd.mk3 && !hrd.no3d && window.THREE) hrd.mk3 = hrd3InitG(); } // 一格做一点（gfxMkGo）
  function* hrd3InitG() { // 起 3D：夜晚的营地、篱笆、4 个门的路障、营火、树；怪 / 弹道 / 碎片都是 InstancedMesh
    const h = hrd;
    const T = THREE, H = HRD.H; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch { h.no3d = 1; return; } h.mkR = renderer;
    yield; renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    yield; const scene = new T.Scene(), sky = 0x0a0f16; scene.background = new T.Color(sky); scene.fog = new T.Fog(sky, 30, 66);
    yield; const cam = new T.PerspectiveCamera(60, 1, 0.5, 140);
    yield; scene.add(new T.HemisphereLight(0x9db0e6, 0x2a2018, 1.0)); const moon = new T.DirectionalLight(0xa9c0ff, 0.8); moon.position.set(-20, 40, 14); scene.add(moon);
    yield; const fire = new T.PointLight(0xff9a3c, 160, 36, 2); fire.position.set(0, 2.6, 0); scene.add(fire);
    yield; const L = c => new T.MeshLambertMaterial({ color: c }), obj = new T.Object3D();
    yield; const inst = (geo, mat, list, f) => { if (!list.length) return null; const im = new T.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => { obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.set(1, 1, 1); f(obj, q, i); obj.updateMatrix(); im.setMatrixAt(i, obj.matrix); }); im.frustumCulled = false; scene.add(im); return im; };
    yield; const dyn = (geo, mat, n) => { const im = new T.InstancedMesh(geo, mat, n); im.count = 0; im.frustumCulled = false; im.cap = n; scene.add(im); return im; }; // 每格都在变的：自己设 count
    yield; const ground = new T.Mesh(new T.PlaneGeometry(180, 180), L(0x1b2a22)); ground.rotation.x = -Math.PI / 2; scene.add(ground);
    yield; const fc = document.createElement('canvas'); fc.width = fc.height = 256; { const x = fc.getContext('2d'); x.fillStyle = '#6a5843'; x.fillRect(0, 0, 256, 256); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 1400; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(40,30,20,.25)' : 'rgba(220,200,160,.12)'; x.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 5, 1 + rnd() * 3); } const g = x.createRadialGradient(128, 128, 10, 128, 128, 120); g.addColorStop(0, 'rgba(255,170,80,.35)'); g.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
    yield; const ftex = new T.CanvasTexture(fc); ftex.colorSpace = T.SRGBColorSpace;
    yield; const floor = new T.Mesh(new T.PlaneGeometry(2 * H + 0.6, 2 * H + 0.6), new T.MeshLambertMaterial({ map: ftex })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02; scene.add(floor);
    yield; const segs = [], posts = []; // 篱笆：每边两段（中间留门）
    yield; HRD_GD.forEach(g => [-1, 1].forEach(sg => { const len = H - HRD.GW / 2, mid = sg * (HRD.GW / 2 + len / 2), tx = -g[1], tz = g[0]; segs.push({ x: g[0] * H + tx * mid, z: g[1] * H + tz * mid, hz: g[0] === 0, len }); for (let k = 0; k <= 4; k++) { const t = sg * (HRD.GW / 2 + len * k / 4); posts.push([g[0] * H + tx * t, g[1] * H + tz * t]); } }));
    yield; inst(new T.BoxGeometry(1, 1, 1), L(0x7a5f3e), segs.flatMap(s => [[s, 0.45], [s, 0.95]]), (o, [s, y]) => { o.position.set(s.x, y, s.z); o.scale.set(s.hz ? s.len : 0.14, 0.16, s.hz ? 0.14 : s.len); });
    yield; inst(new T.CylinderGeometry(0.13, 0.16, 1.35, 6), L(0x5e4830), posts, (o, [x, z]) => o.position.set(x, 0.67, z));
    yield; const gates = HRD_GD.map(g => { const grp = new T.Group(), pl = []; for (let k = 0; k < 4; k++) { const mm = new T.Mesh(new T.BoxGeometry(HRD.GW + 0.2, 0.3, 0.16), new T.MeshLambertMaterial({ color: k % 2 ? 0x9a7748 : 0xb08a55 })); mm.position.set(0, 0.28 + k * 0.36, k % 2 ? 0.12 : -0.12); mm.rotation.z = (k % 2 ? 1 : -1) * 0.06; grp.add(mm); pl.push(mm); } grp.position.set(g[0] * H, 0, g[1] * H); grp.rotation.y = g[0] !== 0 ? Math.PI / 2 : 0; scene.add(grp); grp.pl = pl; return grp; });
    yield; for (let k = 0; k < 3; k++) { const lg = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 1.5, 6), L(0x4a3320)); lg.rotation.set(Math.PI / 2, 0, k * 2.09); lg.rotation.order = 'ZXY'; lg.position.y = 0.16; scene.add(lg); }
    yield; const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,245,210,1)'); g.addColorStop(0.4, 'rgba(255,190,90,.7)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    yield; const spr = (col, add) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, color: col == null ? 0xffffff : col, blending: add === false ? T.NormalBlending : T.AdditiveBlending, fog: false }));
    yield; const flame = spr(); flame.position.set(0, 1.0, 0); scene.add(flame);
    yield; let s = 31; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, trees = [];
    yield; for (let i = 0; i < 400 && trees.length < 46; i++) { const a = rnd() * 6.283, d = 16.5 + rnd() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d; if ((Math.abs(x) < 5 && Math.abs(z) > H) || (Math.abs(z) < 5 && Math.abs(x) > H) || (Math.abs(x) < H + 2.5 && Math.abs(z) < H + 2.5)) continue; trees.push([x, z, 3.5 + rnd() * 3]); }
    yield; inst(new T.CylinderGeometry(0.2, 0.3, 1, 6), L(0x3a2c20), trees, (o, [x, z, hh]) => { o.position.set(x, hh * 0.2, z); o.scale.set(1, hh * 0.4, 1); });
    yield; inst(new T.ConeGeometry(1.6, 1, 7), L(0x1f3a2a), trees, (o, [x, z, hh]) => { o.position.set(x, hh * 0.62, z); o.scale.set(1, hh * 0.85, 1); });
    yield; const geos = [new T.CapsuleGeometry(0.42, 0.45, 3, 8), new T.ConeGeometry(0.42, 1.1, 6), new T.DodecahedronGeometry(0.95, 0), new T.CapsuleGeometry(0.4, 1.1, 3, 8), new T.SphereGeometry(0.5, 8, 6), new T.IcosahedronGeometry(1.7, 0)], caps = [48, 34, 14, 12, 22, 3];
    yield; const em = geos.map((g, k) => dyn(g, new T.MeshLambertMaterial({ color: 0xffffff, emissive: k === 4 ? 0x552200 : 0x0e0e0e }), caps[k]));
    yield; const eyes = dyn(new T.SphereGeometry(0.1, 6, 4), new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), 280);
    yield; const trGeo = new T.BoxGeometry(1, 0.07, 0.07); trGeo.translate(0.5, 0, 0);
    yield; const trm = dyn(trGeo, new T.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending, fog: false }), 48);
    yield; const pm = dyn(new T.BoxGeometry(0.17, 0.17, 0.17), new T.MeshBasicMaterial({ color: 0xffffff }), 150);
    yield; const booms = Array.from({ length: 6 }, () => { const sp = spr(); sp.visible = false; scene.add(sp); return sp; });
    yield; const slam = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.3, depthWrite: false, fog: false })); slam.rotation.x = -Math.PI / 2; slam.position.y = 0.06; slam.visible = false; scene.add(slam);
    yield; const slam2 = new T.Mesh(new T.RingGeometry(0.94, 1, 48), new T.MeshBasicMaterial({ color: 0xff5b5b, transparent: true, opacity: 0.9, depthWrite: false, fog: false, side: T.DoubleSide })); slam2.rotation.x = -Math.PI / 2; slam2.position.y = 0.07; slam2.visible = false; scene.add(slam2);
    yield; const nades = Array.from({ length: 4 }, () => { const mm = new T.Mesh(new T.SphereGeometry(0.18, 8, 6), L(0x2b2f2b)); mm.visible = false; scene.add(mm); return mm; });
    yield; const crates = Array.from({ length: 3 }, () => { const grp = new T.Group(), bx = new T.Mesh(new T.BoxGeometry(0.9, 0.7, 0.9), L(0x9a7748)), beam = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 16, 10, 1, true), new T.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); bx.position.y = 0.35; beam.position.y = 8; grp.add(bx); grp.add(beam); grp.visible = false; scene.add(grp); return grp; });
    renderer.jkSoft().domElement.className = 'hrd3d';
    h.r3 = { renderer, scene, cam, fire, flame, gates, em, eyes, trm, pm, booms, slam, slam2, nades, crates, pl: {}, tu: [], W: 0, Hh: 0, T, obj, col: new T.Color(), white: new T.Color(1, 1, 1), tcol: HRD_T.map(t => new T.Color(t.c)), ecol: HRD_T.map(t => new T.Color(t.ec)), v: new T.Vector3(), pc: {} };
    const cv = $('#hrdCv'); if (cv) cv.insertBefore(renderer.domElement, cv.firstChild);
  }
  function hrd3Man(id) { // 一个人（朝 +x）：身体、头、枪、脚下的圈
    const T = THREE, g = new T.Group(), col = new T.Color(pcolor(id)), mine = id === me.id;
    const body = new T.Mesh(new T.CapsuleGeometry(0.32, 0.55, 3, 8), new T.MeshLambertMaterial({ color: col })); body.position.y = 0.62; g.add(body);
    const head = new T.Mesh(new T.SphereGeometry(0.23, 10, 8), new T.MeshLambertMaterial({ color: 0xe8c39a })); head.position.y = 1.32; g.add(head);
    const gun = new T.Mesh(new T.BoxGeometry(0.75, 0.1, 0.1), new T.MeshLambertMaterial({ color: 0x24221f })); gun.position.set(0.5, 0.86, 0.2); g.add(gun);
    const fl = new T.Sprite(new T.SpriteMaterial({ map: hrd.r3.booms[0].material.map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); fl.scale.set(0.9, 0.9, 1); fl.position.set(1.0, 0.86, 0.2); fl.visible = false; g.add(fl);
    const ring = new T.Mesh(new T.RingGeometry(0.62, 0.78, 24), new T.MeshBasicMaterial({ color: mine ? 0xf6e2a8 : col, transparent: true, opacity: mine ? 0.95 : 0.6, side: T.DoubleSide, depthWrite: false, fog: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05;
    g.scale.setScalar(1.3); const root = new T.Group(); root.add(g); root.add(ring); hrd.r3.scene.add(root); return { root, g, fl };
  }
  function hrd3Tur() { const T = THREE, g = new T.Group(), L = c => new T.MeshLambertMaterial({ color: c }); const base = new T.Mesh(new T.CylinderGeometry(0.4, 0.5, 0.6, 8), L(0x5d666e)); base.position.y = 0.3; g.add(base); const top = new T.Group(), bx = new T.Mesh(new T.BoxGeometry(0.5, 0.3, 0.4), L(0x8a949c)), br = new T.Mesh(new T.BoxGeometry(0.8, 0.12, 0.12), L(0x2b2f33)); br.position.x = 0.55; top.add(bx); top.add(br); top.position.y = 0.75; g.add(top); hrd.r3.scene.add(g); return { g, top }; }
  function hrd3Draw(G, dt, cx, cz) {
    const h = hrd, r3 = h.r3, T = r3.T, cv = r3.renderer.domElement, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return null;
    if (r3.W !== W || r3.Hh !== H) { r3.W = W; r3.Hh = H; r3.renderer.setSize(W, H, false); }
    const now = performance.now(), t = now / 1000, cam = r3.cam, obj = r3.obj, asp = W / H;
    cam.fov = clamp(2 * Math.atan(Math.tan(23 * Math.PI / 180) / asp) * 180 / Math.PI, 38, 76); cam.aspect = asp; cam.updateProjectionMatrix();
    const kz = asp < 1 ? 1.12 : 1, oz = asp < 1 ? 2.2 : -0.2; cam.position.set(cx, 17 * kz, cz + 10.5 * kz + oz); cam.lookAt(cx, 0, cz + oz); // 直屏：人在画面偏上（下面是按钮）
    r3.fire.intensity = 150 + Math.sin(t * 11) * 22 + Math.sin(t * 23) * 12; const fs = 2.3 + Math.sin(t * 13) * 0.25; r3.flame.scale.set(fs, fs * 1.25, 1);
    r3.gates.forEach((g, i) => { const v = h.gates[i] / HRD.GATE, n = v <= 0 ? 0 : Math.ceil(v * 4); g.pl.forEach((p, k) => { p.visible = k < n; p.material.emissive.setHex(h.gfl[i] > 0 ? 0x664422 : 0); }); });
    // 怪 + 眼睛
    const cnt = [0, 0, 0, 0, 0, 0]; let ne = 0;
    for (const e of h.en.values()) {
      if (e.gone) continue; const k = e.k, Tt = HRD_T[k], im = r3.em[k], i = cnt[k]; if (i >= im.cap) continue; const fa = e.fa || 0, bob = Math.abs(Math.sin(t * Tt.sp * 2.6 + e.id * 1.7)) * 0.14, fl = e.fl > 0, sc = (fl ? 1.12 : 1) * (k === 4 ? 1 + Math.sin(t * 14 + e.id) * 0.1 : 1);
      obj.position.set(e.x, Tt.y + bob, e.z); obj.rotation.set(0, -fa, k === 1 ? -0.55 : k === 3 ? -0.18 : 0); obj.scale.set(sc, sc * (k === 2 ? 1.15 : 1), sc); obj.updateMatrix(); im.setMatrixAt(i, obj.matrix); im.setColorAt(i, fl ? r3.white : r3.tcol[k]); cnt[k]++;
      const fx0 = Math.cos(fa), fz0 = Math.sin(fa), er = k === 5 ? 2.2 : k === 2 ? 1.5 : 1;
      for (const sd of [-1, 1]) { if (ne >= r3.eyes.cap) break; obj.position.set(e.x + fx0 * Tt.r * 0.78 - fz0 * sd * Tt.r * 0.36, Tt.ey + bob, e.z + fz0 * Tt.r * 0.78 + fx0 * sd * Tt.r * 0.36); obj.rotation.set(0, 0, 0); obj.scale.set(er, er, er); obj.updateMatrix(); r3.eyes.setMatrixAt(ne, obj.matrix); r3.eyes.setColorAt(ne, r3.ecol[k]); ne++; }
    }
    r3.em.forEach((im, k) => { im.count = cnt[k]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
    r3.eyes.count = ne; r3.eyes.instanceMatrix.needsUpdate = true; if (r3.eyes.instanceColor) r3.eyes.instanceColor.needsUpdate = true;
    // 人
    for (const id of G.ids) {
      const p = hrdOf(id); if (!p) continue; let o = r3.pl[id]; if (!o) o = r3.pl[id] = hrd3Man(id); const dn = h.down[id];
      o.root.position.set(p.x, 0, p.z); o.g.rotation.set(0, -p.a, dn ? Math.PI / 2 : 0); o.g.position.y = dn ? 0.3 : p.mv ? Math.abs(Math.sin((p.walk || 0) * 10)) * 0.07 : 0; o.fl.visible = p.fl > 0 && !dn;
    }
    // 炮塔
    h.tur.forEach((tu, i) => { let o = r3.tu[i]; if (!o) o = r3.tu[i] = hrd3Tur(); o.g.visible = true; o.g.position.set(tu.x, 0, tu.z); o.top.rotation.y = -(tu.a || 0); }); for (let i = h.tur.length; i < r3.tu.length; i++) r3.tu[i].g.visible = false;
    // 补给箱
    r3.crates.forEach((g, i) => { const c = h.crates[i]; g.visible = !!c; if (c) { g.position.set(c.x, 0, c.z); g.rotation.y = t * 0.8; } });
    // 弹道
    let n = 0; for (const tr of h.tr) { if (n >= r3.trm.cap) break; const dx = tr.x1 - tr.x0, dz = tr.z1 - tr.z0, len = Math.hypot(dx, dz); obj.position.set(tr.x0, 0.86, tr.z0); obj.rotation.set(0, -Math.atan2(dz, dx), 0); obj.scale.set(len, tr.mine ? 1.2 : 1, tr.mine ? 1.2 : 1); obj.updateMatrix(); r3.trm.setMatrixAt(n++, obj.matrix); } r3.trm.count = n; r3.trm.instanceMatrix.needsUpdate = true;
    // 碎片
    n = 0; for (const p of h.parts) { if (n >= r3.pm.cap) break; const k = 1 - p.t / p.T; obj.position.set(p.x, p.y, p.z); obj.rotation.set(p.t * 9, p.t * 7, 0); obj.scale.set(k, k, k); obj.updateMatrix(); r3.pm.setMatrixAt(n, obj.matrix); let c = r3.pc[p.c]; if (!c) c = r3.pc[p.c] = new T.Color(p.c); r3.pm.setColorAt(n, c); n++; } r3.pm.count = n; r3.pm.instanceMatrix.needsUpdate = true; if (r3.pm.instanceColor) r3.pm.instanceColor.needsUpdate = true;
    // 爆炸、手雷、夜王的红圈
    r3.booms.forEach((sp, i) => { const b = h.booms[i]; sp.visible = !!b; if (!b) return; const k = b.t / 0.45, sz = b.r * 2.4 * (0.35 + 0.65 * k); sp.position.set(b.x, 1, b.z); sp.scale.set(sz, sz, 1); sp.material.opacity = 1 - k; sp.material.color.setHex(b.slam ? 0xc9a8ff : 0xffffff); });
    r3.nades.forEach((mm, i) => { const nd = h.nades[i]; mm.visible = !!nd; if (nd) { const k = nd.t / HRD.NADE_T; mm.position.set(nd.x0 + (nd.x - nd.x0) * k, 0.9 + Math.sin(k * Math.PI) * 3.2, nd.z0 + (nd.z - nd.z0) * k); } });
    const sl = h.slam; r3.slam.visible = r3.slam2.visible = !!sl; if (sl) { r3.slam.position.set(sl.x, 0.06, sl.z); r3.slam.scale.setScalar(Math.max(0.05, sl.r * sl.p)); r3.slam2.position.set(sl.x, 0.07, sl.z); r3.slam2.scale.setScalar(sl.r); }
    r3.renderer.render(r3.scene, cam);
    const v = r3.v; return (x, y, z) => { v.set(x, y, z).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; };
  }
  function hrdStop() { const h = hrd; if (!h) return; gfxMkOff(h); cancelAnimationFrame(h.raf); window.removeEventListener('keydown', h.kd); window.removeEventListener('keyup', h.ku); window.removeEventListener('pointerup', h.pu); window.removeEventListener('pointercancel', h.pu); if (h.r3) { try { h.r3.renderer.dispose(); h.r3.renderer.domElement.remove(); } catch {} } hrd = null; }
  function hrdSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (hrd && hrd.key === key) return hrd; hrdStop();
    const h = hrd = { key, canvas: document.createElement('canvas'), me: null, pos: {}, bots: {}, en: new Map(), hp: {}, mx: {}, down: {}, rev: {}, grab: {}, gates: [HRD.GATE, HRD.GATE, HRD.GATE, HRD.GATE], gfl: [0, 0, 0, 0], crates: [], tur: [], stat: {}, ph: 'pre', pt: HRD.PRE, wave: Math.max(0, (g.wave || 1) - 1), left: 0, slam: null,
      up: { rate: 1, dmg: 1, spd: 1, fix: 1, pierce: 0, multi: 0, nr: 1 }, ammo: HRD.AMMO, amax: HRD.AMAX, nade: HRD.NADE, ncd: 0, tr: [], nums: [], parts: [], nades: [], booms: [], says: [], hq: {}, hqT: 0, tap: 0, keys: {}, joy: null, aim: null, hold: 0, shake: 0, hurt: 0, last: performance.now(), t0: performance.now(), sent: 0, hud: 0, snap: 0, shop: null, inG: g.ids.includes(me.id), ended: 0, sayDirty: 1, msgH: null, shopH: null, botsOff: 0 };
    h.canvas.className = 'hrd2d'; let bo = 0;
    g.ids.forEach((id, i) => { const a = i / g.ids.length * 6.283 + 0.5, x = Math.cos(a) * 4, z = Math.sin(a) * 4; h.hp[id] = h.mx[id] = HRD.HP; hrdStatOf(id);
      if (id === me.id) h.me = hrdBody(x, z); else if (isBot(id) && role === 'host') h.bots[id] = { ...hrdBody(x, z), up: { rate: 1, dmg: 1, pierce: 0, multi: 0 }, th: Math.random() * 0.4, goal: null, bo: bo++, nt: 10 + Math.random() * 10 }; else h.pos[id] = { ...hrdBody(x, z), tx: null }; });
    if (!h.me) h.me = hrdBody(0, 3);
    const old = rel.get('horde:' + key); if (old) { Object.assign(h, old.my); if (role === 'host') { Object.assign(h, old.h); for (const id in h.bots) if (old.bu[id]) h.bots[id].up = old.bu[id]; } } // 重开网页：升级过的、打倒几只、血、门接着（这一波重来）
    if (role === 'host') hrdHostInit(g, false);
    const MOVE = { w: 1, a: 1, s: 1, d: 1 };
    h.kd = e => { const k = (e.key || '').toLowerCase(); if (MOVE[k]) h.keys[k] = 1; if (e.repeat) return; if (k === ' ') { e.preventDefault(); hrdThrow(); } if (k === 'shift') hrdDash(); if (k === 'e') { if (!hrdStruggle()) h.hold = 1; } };
    h.ku = e => { const k = (e.key || '').toLowerCase(); delete h.keys[k]; if (k === 'e') h.hold = 0; };
    // 重画时按钮会被换掉：手指放开一律在 window 收（摇杆、瞄准盘、按住的 ✋）
    h.pu = e => { if (!hrd) return; const rel = (pid, joy, kn, f) => { if (h[pid] !== e.pointerId) return; h[pid] = null; f(); const j = $(joy), b = $(kn); if (j) j.classList.remove('on'); if (b) b.style.transform = ''; }; rel('joyPid', '#hrdJoy', '#hrdKnob', () => (h.joy = null)); rel('aimPid', '#hrdAim', '#hrdAimK', () => (h.aim = null)); if (h.actPid === e.pointerId) { h.actPid = null; h.hold = 0; } };
    window.addEventListener('keydown', h.kd); window.addEventListener('keyup', h.ku); window.addEventListener('pointerup', h.pu); window.addEventListener('pointercancel', h.pu);
    const loop = () => { if (!hrd || hrd.key !== key) return; hrdFrame(); hrd.raf = requestAnimationFrame(loop); }; h.raf = requestAnimationFrame(loop);
    if (!window.__hrdNo3d) cmLoad3().then(ok => { if (hrd && hrd.key === key) { if (ok) hrd3Init(); else hrd.no3d = 1; } }); else h.no3d = 1; // 3D 慢慢载，载好之前先画 2D
    return h;
  }
  GAMES.horde = {
    icon: '🧟', name: '尸潮守夜', sub: '一起守营地：怪一波一波冲进来，倒了要救、门坏要修', tags: ['合作', '动作'], color: '#4f7a3a', min: 1, max: 6, chips: false, full: true, fresh: 3,
    how: '大家是同一队，晚上守一个小营地。怪一波一波从 4 个门冲进来。左边摇杆走路；不用按，枪会自动瞄准最近的怪、自动开（右下角圆盘拖着 = 自己瞄）。队友倒下：走到他旁边按住 ➕ 救起来。门的路障被打坏：站到门边按住 🔧 修（修的时候不能开枪，叫别人帮你挡）。📦 补给箱会掉在营地里：谁捡到，全队一起加子弹 / 补血 / 手雷。路障挡得住大部分的怪，但是黄色的「飞毛腿」和粉红色的「抓手」会翻进来。「抓手」会抓住一个人，他动不了：别人把它打掉，或者自己狂点 💢 挣脱。橘色的「炸弹虫」要在门外打掉（打爆会炸到旁边的怪）。👹 夜王砸地前地上有红圈，快跑出去。每打完一波，10 秒内每人选一个升级（射速、伤害、血量、炮塔…），倒下的人也会站起来。全部人都倒下 = 输；顶完最后一波 = 赢。一个人也能玩（电脑队友陪你），不用网络。',
    defaults: { n: 5, fill: 3, diff: 1 },
    settings(V) {
      const o = gopt(V, 'horde'), n = +o.n === 8 ? 8 : 5, f = [1, 3, 4].includes(+o.fill) ? +o.fill : 3, d = [0, 1, 2].includes(+o.diff) ? +o.diff : 1;
      return `<label>打几波</label><div class="seg">${[[5, '5 波（快）'], [8, '8 波（长）']].map(([k, t]) => `<button class="${n === k ? 'on' : ''}" data-opt="horde:n:${k}">${t}</button>`).join('')}</div><label>电脑队友补到几个人</label><div class="seg">${[[1, '不补'], [3, '3 人'], [4, '4 人']].map(([k, t]) => `<button class="${f === k ? 'on' : ''}" data-opt="horde:fill:${k}">${t}</button>`).join('')}</div><label>难度</label><div class="seg">${['😌 轻松', '😤 普通', '💀 地狱'].map((t, k) => `<button class="${d === k ? 'on' : ''}" data-opt="horde:diff:${k}">${t}</button>`).join('')}</div><p class="hint">人越多怪越多。${n === 8 ? '第 4 波和最后一波有 👹 夜王。' : '最后一波有 👹 夜王。'}一个人也能玩，电脑在你的手机上跑，不用网络。</p>`;
    },
    start(st, ids) {
      ids = ids.slice(0, 6); const o = gopt(st, 'horde'), fill = [1, 3, 4].includes(+o.fill) ? +o.fill : 3; let k = 0;
      const used = new Set(st.players.map(p => p.name)), bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); return id; }; // 名字不跟房间里原本的电脑撞
      while (ids.length < fill && ids.length < 6) ids.push(bot());
      return { ids, seed: Math.floor(Math.random() * 1e9), n: +o.n === 8 ? 8 : 5, diff: [0, 1, 2].includes(+o.diff) ? +o.diff : 1, ph: 'play', wave: 1, win: 0, stat: {}, rank: [], mvp: null, t0: Date.now() };
    },
    view: st => st.g, stop: hrdStop,
    onMsg(m) {
      const h = hrd, G = hrdG(); if (!h || !G || G.ph !== 'play') return;
      if (m.t === 'hrm') { if (m.id === me.id || h.bots[m.id] || !G.ids.includes(m.id)) return; const p = h.pos[m.id] || (h.pos[m.id] = { ...hrdBody(+m.x || 0, +m.z || 0), tx: null }); hrdNet(p, +m.x || 0, +m.z || 0); p.a = +m.a || 0; p.f = m.f ? 1 : 0; p.act = m.ac || ''; p.fx = m.fx || 1; }
      else if (m.t === 'hrs') { if (role !== 'host') hrdOnSnap(G, m); }
      else if (m.t === 'hrh') { if (role !== 'host' || !G.ids.includes(m.id) || h.ph !== 'fight') return; for (const [eid, d] of m.h || []) { const e = h.en.get(eid); if (e) hrdHostDmg(m.id, e, clamp(+d || 0, 0, 900)); } if (m.s) { const e = h.en.get(h.grab[m.id]); if (e) hrdHostDmg(m.id, e, Math.min(+m.s || 0, 12) * HRD.TAP); } }
      else if (m.t === 'hrg') { if (m.id !== me.id) { hrdNadeAdd(m.id, m.x0, m.z0, m.x, m.z, m.r); sfx.whoosh(); } }
      else if (m.t === 'hru') { if (role === 'host') hrdHostPick(G, m.id, m.k, m.x, m.z); }
      else if (m.t === 'hre') { if (role !== 'host') hrdOnEv(m); }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', st = g.stat || {}, tot = g.ids.reduce((a, id) => a + ((st[id] || [])[0] || 0), 0);
      const end = done ? `<div class="endcard"><h3>${g.win ? '🎉 守住了！' : '💀 营地失守'}</h3><p class="sub">${g.win ? `${g.n} 波全部顶住` : `撑到第 ${g.wave} / ${g.n} 波`} · 一共打倒 ${tot} 只</p>${(g.rank && g.rank.length ? g.rank : g.ids).map((id, i) => { const s = st[id] || [0, 0, 0, 0, 0]; return `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${i === 0 ? '👑' : i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}${i === 0 ? '<small>MVP</small>' : ''}</span><b>打倒 ${s[0]}<small>伤害 ${s[1]} · 救 ${s[2]}</small></b></div>`; }).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="hrdAgain">再来一局</button><button class="btn" id="hrdLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const pad = inG && !done ? `<div class="hrd-pad" id="hrdPad"><div class="hrd-joy" id="hrdJoy"><b id="hrdKnob"></b></div><div class="hrd-btns"><button class="hrd-b ds" id="hrdDash"><span>💨</span><small>翻滚</small></button><button class="hrd-b nd" id="hrdNadeB"><span>💣</span><small id="hrdNadeN">×${HRD.NADE}</small></button><button class="hrd-b ac dim" id="hrdAct"><span id="hrdActI">✋</span><small id="hrdActT">救人 / 修门</small></button><div class="hrd-aim" id="hrdAim"><b id="hrdAimK"></b><small>拖 = 自己瞄</small></div></div></div>` : '';
      const hud = `<div class="hrd-hud">${inG ? `<div class="hrd-hp" id="hrdHp"><div class="hrd-hpl" id="hrdHpL"><span>❤️</span><i><b id="hrdHpB"></b></i><em id="hrdHpT">100</em></div><div class="hrd-st"><span>🔫 <b id="hrdAmmo">${HRD.AMMO}</b></span><span>💣 <b id="hrdNadeC">${HRD.NADE}</b></span></div></div>` : ''}<div class="hrd-mid" id="hrdMid"><b id="hrdWave">第 ${Math.max(1, g.wave || 1)} / ${g.n} 波</b><span id="hrdLeft">准备…</span><div class="hrd-bossbar" id="hrdBoss"><i id="hrdBossB"></i></div></div><canvas class="hrd-map" id="hrdMap"></canvas><div class="hrd-say" id="hrdSay"></div><div class="hrd-msg" id="hrdMsg"></div></div>`;
      const shop = inG && !done ? '<div class="hrd-shop" id="hrdShop"></div>' : '';
      return {
        html: `<div class="cv${inG && !done ? '' : ' out'}" id="hrdCv">${hud}${pad}${shop}${end}</div>`,
        bind() {
          const s = hrdSetup(V), cv = $('#hrdCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.msgH = null; s.shopH = null; s.sayDirty = 1; s.overDrawn = 0;
          on('hrdAgain', lobby.start); on('hrdLobby', lobby.toLobby);
          const stick = (q, kq, pid, put) => { const j = $(q); if (!j) return; const mv = e => { const b = j.getBoundingClientRect(), jr = b.width * 0.32, dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, jr / (d || 1)), kn = $(kq); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; put(d > 6 ? { x: dx / d * Math.min(1, d / jr), y: dy / d * Math.min(1, d / jr), d } : null); };
            j.onpointerdown = e => { e.preventDefault(); try { j.setPointerCapture(e.pointerId); } catch {} s[pid] = e.pointerId; j.classList.add('on'); mv(e); }; j.onpointermove = e => { if (s[pid] === e.pointerId) mv(e); }; };
          stick('#hrdJoy', '#hrdKnob', 'joyPid', v => (s.joy = v));
          stick('#hrdAim', '#hrdAimK', 'aimPid', v => (s.aim = v ? { x: v.x / Math.hypot(v.x, v.y), y: v.y / Math.hypot(v.x, v.y) } : null)); // 瞄准盘：只看方向
          const tap = (id, f) => { const b = $(id); if (b) b.onpointerdown = e => { e.preventDefault(); f(e); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); }; };
          tap('#hrdNadeB', () => hrdThrow()); tap('#hrdDash', () => hrdDash());
          const ab = $('#hrdAct'); if (ab) ab.onpointerdown = e => { e.preventDefault(); if (hrdStruggle()) return; try { ab.setPointerCapture(e.pointerId); } catch {} s.actPid = e.pointerId; s.hold = 1; };
          const sh = $('#hrdShop'); if (sh) sh.onclick = e => { const c = e.target.closest ? e.target.closest('[data-up]') : null; if (c) hrdPickUp(c.dataset.up); };
          if (done && fx.once('hrdDone:' + g.seed)) { g.win ? (sfx.big(), fx.confetti()) : sfx.lose(); }
        },
      };
    },
  };
