  // ═════════ 🎯 孤岛狙击（2026-12-16 加）═════════
  // 原创的「最后站着的赢」：大家掉在一个小岛上，人手一把狙击枪。安全圈一步一步缩小，圈外的雾每秒扣血。最后站着的人（组队 = 最后一队）赢这一局；1 / 3 / 5 局。
  // 操作：左手摇杆走路；右半边画面拖 = 转头 / 瞄准；🔭 点一下开镜、再点关镜；🔥 开枪（没开镜 = 比较不准）；🔄 换弹；🧎 蹲（躲草里、比较稳）。
  // 2026-12-22 第二轮：⚔️ 对狙（g.kind = 'duel'：两边对打、五局三胜、两边一样的小岛、75 秒才慢慢缩圈）；⚙️ 每台手机自己的设定（localStorage 'pg.snipe.set'）：「按住开镜，放手开枪」、「🌀 陀螺仪瞄准」+ 灵敏度 + 回正，默认都关。
  // 枪：拉栓 1.2 秒一发，一个弹夹 5 发。爆头一枪倒；打身体 55，两枪倒（有 🛡️ 护甲要三枪）。开镜会轻轻晃，按久一点 / 蹲着比较稳；镜里有一点点吸附，不会太难。
  // 同步：每人自己算自己的走路、瞄准、开枪（不等网络）；房主判打中 / 倒下 / 圈 / 电脑：
  //  · 'zjm' 位置（POS_T，排队只留最新）· 'zjf' 开枪（起点、终点、打到谁，马上送）· 'zjd' 房主算好的伤害（马上送）· 'zjh' 每秒大家的血 · 'zjp' 我要捡道具 → 'zjpi' 房主说谁捡到
  //  · 倒下、每局结果、整场结果 → save 进 st.g（dead / wins / ko / bh / pl / round / ph）
  // 一个人玩（只有你 + 电脑）：完全不用网络——不广播；状态直接改在自己手机（zjSave 改 S），下次大厅存档才写上服务器。飞机上也能玩。
  // 画面：three.js（镜头大逃杀的 cmLoad3()）第一人称，开镜 = 放大 + 镜框；载不到 / 太卡 → 2D 俯视（照样能玩）。
  const ZJ = { ISL: 100, EDGE: 97, PR: 0.4, HP: 100, BODY: 55, AR: 50, AR_K: 0.5, HEAL: 40, MAG: 5, BOLT: 1.2, RELOAD: 2.2, SPD: 5.2, CSPD: 2.4, SC_K: 0.55, EYE: 1.6, CEYE: 1.05, HFOV: 64, SCF: 6, SCF2: 3, RANGE: 320,
    CD1: 4, CDN: 7, R_TIME: 160, SEND: 80, HIP: 0.035, SWAY: 0.004, AA: 0.6, HOLD: 0.2, BOT_RT: 2.0, BOT_CD: 3.2, SAFE: 8, BOT_SEE: 75, GRASS_SEE: 14, REV: 1.5, SLOW: 0.055, ITEMS: 13, IT_R: 1.4, KILLFEED: 4,
    JUMP: 4.8, GRAV: 13, STEP: 0.52, CLIMB: 1.25, KNOCK: 20, REVIVE: 4, REV_R: 1.8, CRAWL: 1.0, KN_HP: 30, FRAG: 125, FRAG_R: 6.5, FUSE: 2.4, SFUSE: 1.4, SMOKE_T: 14, SMOKE_R: 4.8, THROW: 15, NADE_MAX: 3, BOT_NADE: 0.18, TP_D: 3, DROP: 32, DROPF: 6, CKC: 12000, CKT: 4 }; // 跳、爬、倒地 / 救人、手雷 / 烟雾弹、第三人称
  const ZJ_Z = [[20, 36, 66, 3], [52, 66, 42, 5], [80, 94, 24, 8], [106, 120, 11, 12], [132, 146, 0, 20]]; // [开始缩, 缩完, 缩到半径, 圈外每秒扣]；第一次缩之前整个岛都安全（圈外每秒 2）
  const ZJ_TC = ['#e5484d', '#4c7dff'], ZJ_TN = ['🔴 红队', '🔵 蓝队'];
  const ZJ_IT = { heal: { e: '🩹', n: '绷带 +40' }, armor: { e: '🛡️', n: '护甲' }, scope: { e: '🔭', n: '高倍镜' }, frag: { e: '💣', n: '手雷' }, smoke: { e: '💨', n: '烟雾弹' }, box: { e: '📦', n: '空投：满血、护甲、高倍镜、手雷' } }, ZJ_IK = ['heal', 'armor', 'frag', 'smoke', 'heal', 'scope', 'armor', 'frag', 'smoke', 'heal', 'frag', 'smoke', 'armor'];
  const ZJ_ZD = [[75, 100, 24, 4], [100, 120, 6, 8]]; // ⚔️ 对狙：75 秒前不缩；拖太久才慢慢缩（圈心在正中间）
  const zjZL = () => (zj && zj.duel ? ZJ_ZD : ZJ_Z);
  let zj = null;
  // 每台手机自己的设定（不跟房间走）：按住开镜放手开枪、陀螺仪瞄准、陀螺仪灵敏度
  const ZJ_SK = 'pg.snipe.set', zjSet = (() => { const d = { hold: false, gyro: false, sens: 1, tp: false }; try { return Object.assign(d, JSON.parse(localStorage.getItem(ZJ_SK) || '{}')); } catch { return d; } })();
  function zjSetSave(p) { Object.assign(zjSet, p); try { localStorage.setItem(ZJ_SK, JSON.stringify(zjSet)); } catch {} }
  POS_T.add('zjm'); POS_T.add('zjh'); // 位置 / 每秒的血：排队只留最新
  (() => { const s = document.createElement('style'); s.textContent = `
#zjCv{background:#0c1316}
#zjCv>canvas.sn3d{z-index:0}
#zjCv>canvas.sn2d{z-index:1;pointer-events:none}
.sn-look{position:absolute;right:0;top:0;bottom:0;width:56%;z-index:3;touch-action:none}
.sn-scope{position:absolute;inset:0;z-index:2;pointer-events:none;display:none;--sr:150px;background:radial-gradient(circle at 50% 50%,transparent 0,transparent var(--sr),#040404 calc(var(--sr) + 1.5px))}
#zjCv.scoped .sn-scope{display:block}
.sn-scope i{position:absolute;left:50%;top:50%;width:calc(var(--sr) * 2);height:calc(var(--sr) * 2);transform:translate(-50%,-50%);border-radius:50%;box-shadow:inset 0 0 46px 14px rgba(0,0,0,.6),0 0 0 2px rgba(255,207,61,.5)}
.sn-scope i::before,.sn-scope i::after{content:'';position:absolute;left:50%;top:50%;background:rgba(8,8,8,.85);transform:translate(-50%,-50%)}
.sn-scope i::before{width:100%;height:1.5px;background:linear-gradient(90deg,rgba(8,8,8,.9) 0 42%,transparent 42% 58%,rgba(8,8,8,.9) 58%)}
.sn-scope i::after{height:100%;width:1.5px;background:linear-gradient(180deg,rgba(8,8,8,.9) 0 42%,transparent 42% 58%,rgba(8,8,8,.9) 58%)}
.sn-scope b{position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:#ff4a3d;box-shadow:0 0 6px #ff4a3d}
.sn-xh{position:absolute;left:50%;top:50%;z-index:2;width:0;height:0;pointer-events:none}
.sn-xh .sn-dot{position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;border:1.5px solid rgba(255,224,138,.75);box-shadow:0 0 0 1px rgba(0,0,0,.35)}
.sn-xh .sn-dot::after{content:'';position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1.5px 0 0 -1.5px;border-radius:50%;background:#ffe08a}
#zjCv.scoped .sn-dot,#zjCv.dead .sn-dot,#zjCv.flat .sn-dot{display:none}
.sn-hm{position:absolute;left:-13px;top:-13px;width:26px;height:26px;opacity:0;background:linear-gradient(45deg,transparent 44%,#fff 44% 56%,transparent 56%) center/100% 100%,linear-gradient(-45deg,transparent 44%,#fff 44% 56%,transparent 56%) center/100% 100%;-webkit-mask:radial-gradient(circle,transparent 5px,#000 5.5px);mask:radial-gradient(circle,transparent 5px,#000 5.5px)}
.sn-hm.on{animation:zjHm .35s ease-out}
.sn-hm.hd{background:linear-gradient(45deg,transparent 42%,#ff5b4a 42% 58%,transparent 58%) center/100% 100%,linear-gradient(-45deg,transparent 42%,#ff5b4a 42% 58%,transparent 58%) center/100% 100%}
@keyframes zjHm{0%{opacity:1;transform:scale(1.5)}70%{opacity:1;transform:scale(1)}100%{opacity:0}}
.sn-hud{position:absolute;inset:0;z-index:4;pointer-events:none;font-variant-numeric:tabular-nums}
.sn-hp{position:absolute;left:calc(8px + env(safe-area-inset-left));top:8px;box-sizing:border-box;width:132px;padding:7px 10px 8px;border-radius:12px;background:rgba(18,29,65,.66);border:1px solid var(--hair2);box-shadow:0 6px 18px rgba(0,0,0,.35)}
.sn-hpl{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--ink)}
.sn-hpl+.sn-hpl{margin-top:4px}
.sn-hpl span{width:14px;font-size:11px;text-align:center}
.sn-hpl i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}
.sn-hpl i b{display:block;height:100%;width:100%;border-radius:3px;background:linear-gradient(90deg,#4fbf77,#8fe3a8);transition:width .15s}
.sn-hpl.low i b{background:linear-gradient(90deg,#d2443a,#ff7b6b)}
.sn-arl i b{background:linear-gradient(90deg,#4c7dff,#9cc0ff)}
.sn-hpl em{font-style:normal;font-weight:800;width:24px;text-align:right;color:var(--gold2)}
.sn-ammo{display:flex;align-items:center;gap:4px;margin-top:6px;font-size:11px;color:var(--mute)}
.sn-ammo i{width:6px;height:13px;border-radius:2px;background:var(--gold);box-shadow:0 0 4px rgba(255,207,61,.4)}
.sn-ammo i.x{background:rgba(255,255,255,.12);box-shadow:none}
.sn-ammo small{margin-left:auto;font-size:10px;color:var(--gold2)}
.sn-mid{position:absolute;left:50%;top:8px;transform:translateX(-50%);min-width:96px;padding:5px 11px 6px;border-radius:12px;background:rgba(18,29,65,.66);border:1px solid var(--hair2);text-align:center;line-height:1.15;white-space:nowrap}
.sn-mid b{font:900 19px var(--fd);color:var(--gold2)}.sn-mid small{font-size:10px;color:var(--mute);margin-left:3px}
.sn-mid span{display:block;font-size:11px;color:var(--ink);margin-top:2px}
.sn-mid span.go{color:#ffb4a8}
#zjCv canvas.sn-map{position:absolute;inset:auto;right:calc(8px + env(safe-area-inset-right));left:auto;top:8px;width:84px;height:84px;border-radius:50%;border:1px solid var(--hair2);box-shadow:0 6px 18px rgba(0,0,0,.4);background:rgba(18,29,65,.55)}
.sn-feed{position:absolute;right:calc(8px + env(safe-area-inset-right));top:100px;width:176px;display:flex;flex-direction:column;align-items:flex-end;gap:3px}
.sn-feed div{max-width:100%;padding:2px 8px;border-radius:8px;background:rgba(18,29,65,.62);font-size:11px;line-height:15px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:rowin .25s both}
.sn-feed div b{color:var(--gold2);font-weight:800}.sn-feed div.me{box-shadow:inset 0 0 0 1px rgba(255,207,61,.55)}
.sn-msg{position:absolute;left:50%;top:24%;transform:translateX(-50%);width:min(300px,78%);padding:14px 14px 13px;border-radius:16px;background:rgba(18,29,65,.72);border:1px solid var(--hair2);text-align:center;color:var(--ink);display:none}
.sn-msg.on{display:block}
.sn-msg h4{margin:0;font:900 44px/1 var(--fd);color:var(--gold2)}
.sn-msg h5{margin:0 0 6px;font:900 20px/1.2 var(--fd);color:var(--gold2)}
.sn-msg p{margin:5px 0 0;font-size:12px;line-height:1.45;color:var(--ink);opacity:.9}
.sn-msg p.m{color:var(--mute)}
.sn-warn{position:absolute;left:50%;top:36%;transform:translateX(-50%);padding:4px 12px;border-radius:99px;background:rgba(120,20,16,.78);border:1px solid rgba(255,140,120,.5);color:#ffe0da;font-size:12px;font-weight:800;white-space:nowrap;display:none}
.sn-warn.on{display:block;animation:zjPulse 1s ease-in-out infinite}
@keyframes zjPulse{50%{opacity:.6}}
#zjCv::after{content:'';position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .25s;box-shadow:inset 0 0 90px 30px rgba(150,40,200,.55)}
#zjCv.fog::after{opacity:1}
#zjCv.hurt::after{opacity:1;transition:none;box-shadow:inset 0 0 110px 34px rgba(220,30,30,.6)}
.sn-pad{position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;justify-content:space-between;align-items:flex-end;padding:0 calc(12px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));pointer-events:none;user-select:none;-webkit-user-select:none}
.sn-pad>*{pointer-events:auto}
#zjCv.dead .sn-pad{display:none}
.sn-joy{position:relative;width:124px;height:124px;border-radius:50%;background:radial-gradient(circle,rgba(18,29,65,.3) 55%,rgba(255,207,61,.16));border:1px solid var(--hair2);touch-action:none;box-sizing:border-box}
.sn-joy b{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe08a,#b88f45 70%,#5e4520);box-shadow:0 3px 10px rgba(0,0,0,.55);pointer-events:none}
.sn-joy:not(.on) b{transition:transform .12s ease-out}
.sn-btns{position:relative;width:192px;height:178px;pointer-events:none}
.sn-b{pointer-events:auto;position:absolute;border-radius:50%;border:1px solid var(--hair2);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;line-height:1;touch-action:none;-webkit-tap-highlight-color:transparent;background:radial-gradient(circle at 40% 30%,rgba(41,63,121,.82),rgba(19,31,68,.86));box-shadow:0 6px 16px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08);overflow:hidden;padding:0}
.sn-b span{position:relative;z-index:1}
.sn-b small{position:relative;z-index:1;font-size:9px;font-weight:700;margin-top:3px;color:var(--mute);white-space:nowrap}
.sn-b::after{content:'';position:absolute;inset:0;background:conic-gradient(rgba(0,0,0,.62) calc(var(--cd,0) * 1turn),transparent 0);pointer-events:none}
.sn-b.sc{right:0;bottom:0;width:96px;height:96px;font-size:34px;border:1.5px solid var(--gold);box-shadow:0 0 0 4px rgba(255,207,61,.14),0 6px 18px rgba(0,0,0,.5)}
.sn-b.fi{right:104px;bottom:6px;width:72px;height:72px;font-size:28px}
.sn-b.rl{right:12px;bottom:110px;width:56px;height:56px;font-size:21px}
.sn-b.cr{right:106px;bottom:96px;width:56px;height:56px;font-size:21px}
.sn-b.on{border-color:var(--gold2);background:radial-gradient(circle at 40% 30%,rgba(120,92,48,.9),rgba(31,48,95,.92))}
.sn-b.sc.on{transform:scale(.95)}
#zjCv .endcard .erow b{text-align:right}#zjCv .endcard .erow b small{color:var(--mute);display:block;margin:0}#zjCv .endcard .erow>span:nth-child(3){min-width:0;flex:1}
.sn-set{position:absolute;pointer-events:auto;top:8px;right:calc(98px + env(safe-area-inset-right));width:36px;height:36px;border-radius:50%;border:1px solid var(--hair2);background:rgba(18,29,65,.66);color:var(--ink);font-size:17px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.sn-ctr{position:absolute;left:calc(12px + env(safe-area-inset-left));bottom:calc(150px + env(safe-area-inset-bottom));height:32px;padding:0 12px;border-radius:99px;border:1px solid var(--gold);background:rgba(18,29,65,.72);color:var(--gold2);font:800 12px inherit;white-space:nowrap;display:none;pointer-events:auto}
#zjCv.gyro .sn-ctr{display:block}
.sn-mid b i{font-style:normal}
.sn-msg h4.sc{font-size:40px;letter-spacing:2px}.sn-msg h4.sc i{font-style:normal}
.sn-sheet{position:absolute;inset:0;z-index:9;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.55);padding:12px;box-sizing:border-box}
.sn-sheet.on{display:flex}
.sn-sh{width:min(350px,100%);max-height:100%;overflow:auto;box-sizing:border-box;padding:14px 16px 16px;border-radius:18px;background:var(--panel);border:1px solid var(--hair2);box-shadow:0 18px 40px rgba(0,0,0,.55)}
.sn-sh h5{margin:0 0 4px;font:900 18px var(--fd);color:var(--gold2)}.sn-sh>p{margin:0 0 6px;font-size:11px;color:var(--mute)}
.sn-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line);cursor:pointer}
.sn-row>span{flex:1;display:flex;flex-direction:column;gap:3px}.sn-row b{font-size:14px;color:var(--ink)}.sn-row small{font-size:11px;color:var(--mute);line-height:1.35}
.sn-sw{appearance:none;-webkit-appearance:none;width:46px;height:26px;border-radius:99px;background:rgba(255,255,255,.14);position:relative;flex:none;margin:0;cursor:pointer;transition:background .15s}
.sn-sw::after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#cfc8bb;transition:transform .15s}
.sn-sw:checked{background:var(--gold)}.sn-sw:checked::after{transform:translateX(20px);background:#fff}
.sn-row input[type=range]{width:118px;accent-color:var(--gold)}
.sn-gy{font-size:11px;color:#ffb4a8;min-height:0}.sn-gy:empty{display:none}
.sn-bt2{display:flex;gap:8px;margin-top:8px}.sn-bt2 .btn{flex:1;margin:0}
.sn-btns{height:240px}
.sn-b.jp{right:40px;bottom:172px;width:52px;height:52px;font-size:20px}
.sn-b.nd{right:120px;bottom:160px;width:50px;height:50px;font-size:19px}
.sn-b.nd.no{display:none}
.sn-nsw{pointer-events:auto;position:absolute;right:120px;bottom:214px;width:50px;height:22px;border-radius:99px;border:1px solid var(--hair2);background:rgba(18,29,65,.72);color:var(--ink);font:800 10px/1 inherit;padding:0;display:none;touch-action:none}
.sn-nsw.on{display:block}
#zjCv.knock .sn-b.fi,#zjCv.knock .sn-b.sc,#zjCv.knock .sn-b.rl,#zjCv.knock .sn-b.cr,#zjCv.knock .sn-b.jp,#zjCv.knock .sn-b.nd,#zjCv.knock .sn-nsw{visibility:hidden}
#zjCv.knock::after{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse at center,transparent 35%,rgba(150,20,14,.45));animation:zjPulse 1.4s ease-in-out infinite}
.sn-aimw{position:absolute;left:50%;top:calc(36% + 30px);transform:translateX(-50%);padding:4px 12px;border-radius:99px;background:rgba(90,60,8,.82);border:1px solid rgba(255,224,138,.6);color:#ffeec4;font-size:12px;font-weight:800;white-space:nowrap;display:none;z-index:4;pointer-events:none}
.sn-say{position:absolute;left:50%;top:29%;transform:translateX(-50%);max-width:92%;box-sizing:border-box;padding:7px 15px;border-radius:99px;background:rgba(18,29,65,.84);border:1px solid var(--hair2);box-shadow:0 6px 18px rgba(0,0,0,.3);font:900 16px/1.25 var(--fd);color:var(--gold2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:none;z-index:5}
.sn-say.on{display:block;animation:zjSay .22s both}
@keyframes zjSay{from{transform:translateX(-50%) scale(.6)}70%{transform:translateX(-50%) scale(1.07)}to{transform:translateX(-50%)}}
.sn-gh{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:6;display:none;flex-direction:column;align-items:center;gap:8px;width:min(340px,92%)}
.sn-gh.on{display:flex}
@media (orientation:landscape){.sn-gh{flex-direction:row;width:min(600px,72%);bottom:calc(10px + env(safe-area-inset-bottom))}.sn-gh>b{flex:none;max-width:42%}.sn-gh>div{flex:1;width:auto}.sn-gh button{height:44px}}
.sn-gh>b{max-width:100%;padding:4px 14px;border-radius:99px;background:rgba(18,29,65,.72);font:800 13px/1.4 inherit;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sn-gh>div{display:flex;gap:10px;width:100%;justify-content:center}
.sn-gh button{flex:1;max-width:170px;height:50px;border-radius:16px;border:1.5px solid var(--hair2);background:rgba(18,29,65,.82);color:#fff;font:900 15px/1 var(--fd);touch-action:manipulation}
.sn-gh button.ck{background:linear-gradient(180deg,#ffd76a,#ff9d3d);color:#4a2600;border-color:#ffe9b0}
.sn-gh button.no{opacity:.55}
#zjCv.dead .sn-ammo{display:none}
.sn-aimw.on{display:block;animation:zjPulse .8s ease-in-out infinite}
.sn-rv{position:absolute;left:50%;top:58%;transform:translateX(-50%);z-index:6;height:36px;padding:0 16px;border-radius:99px;border:1.5px solid #8fe3a8;background:rgba(10,40,20,.82);color:#d8ffe4;font:800 13px/1 inherit;display:none;touch-action:none;overflow:hidden;white-space:nowrap}
.sn-rv.on{display:block}
.sn-rv i{position:absolute;left:0;top:0;bottom:0;background:rgba(143,227,168,.35);width:calc(var(--p,0) * 100%);pointer-events:none}
.sn-rv span{position:relative}
.sn-pre{margin:10px 0 2px;padding:10px 12px;border-radius:12px;border:1px solid var(--hair2);background:rgba(255,255,255,.04);text-align:left}
.sn-pre>b{display:block;font-size:13px;margin-bottom:6px}
.sn-pre label{display:flex;align-items:center;gap:8px;font-size:13px;padding:5px 0}
.sn-pre input[type=checkbox]{width:18px;height:18px;flex:none;accent-color:var(--gold)}
.sn-pre input[type=range]{flex:1;min-width:0}
.sn-pre small{display:block;color:var(--mute);font-size:11px;margin-top:4px}
.sn-pre .sn-tpw{display:flex;gap:6px;margin:4px 0}
.sn-pre .sn-tpw button{flex:1;height:32px;border-radius:9px;border:1px solid var(--hair2);background:transparent;color:var(--ink);font:700 12px inherit}
.sn-pre .sn-tpw button.on{border-color:var(--gold);background:rgba(255,207,61,.18);color:var(--gold2)}
@media (orientation:landscape) and (max-height:560px){
.sn-set{right:calc(86px + env(safe-area-inset-right));width:32px;height:32px;font-size:15px}
.sn-ctr{left:calc(120px + env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom))}
.sn-sh{width:min(520px,100%);padding:10px 16px 12px}.sn-sh>p{display:none}.sn-row{padding:6px 0}.sn-bt2{margin-top:6px}.sn-bt2 .btn{min-height:0;padding:9px}
.sn-pad{padding:0 calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left))}
.sn-joy{width:100px;height:100px}.sn-joy b{width:40px;height:40px;margin:-20px 0 0 -20px}
.sn-btns{width:162px;height:142px}
.sn-b small{font-size:8px;margin-top:2px}
.sn-b.sc{width:78px;height:78px;font-size:27px}
.sn-b.fi{right:86px;bottom:4px;width:58px;height:58px;font-size:22px}
.sn-b.rl{right:8px;bottom:88px;width:46px;height:46px;font-size:17px}
.sn-b.cr{right:90px;bottom:76px;width:46px;height:46px;font-size:17px}
.sn-hp{width:144px;padding:6px 9px}
#zjCv canvas.sn-map{width:72px;height:72px}
.sn-feed{top:84px;right:auto;left:calc(8px + env(safe-area-inset-left));width:200px;align-items:flex-start;max-height:94px;overflow:hidden}
.sn-msg{top:66px;padding:10px 12px}.sn-msg h4{font-size:34px}.sn-msg h5{font-size:17px}
.sn-btns{height:190px}
.sn-b.jp{right:44px;bottom:138px;width:44px;height:44px;font-size:17px}
.sn-b.nd{right:104px;bottom:128px;width:42px;height:42px;font-size:16px}
.sn-nsw{right:104px;bottom:172px;width:42px;height:18px;font-size:9px}
.sn-rv{top:56%}
.sn-say{top:66px;font-size:15px;max-width:48%;padding:6px 14px}
.sn-gh{bottom:calc(10px + env(safe-area-inset-bottom))}.sn-gh button{height:42px}
}
`; document.head.appendChild(s); })();

  // ── 小工具 ──
  const zjG = () => S && S.phase === 'play' && S.game === 'snipe' && S.g;
  const zjEl = G => fx.tk('snq:' + G.seed + ':' + (G.round || 1)) / 1000 - ((G.round || 1) > 1 ? ZJ.CDN : ZJ.CD1) + (zj ? zj.tOff || 0 : 0); // 每局重新倒数（tOff：测试用，快转）
  const zjLocal = G => { G = G || zjG(); return !!G && role === 'host' && G.ids.includes(me.id) && G.ids.every(id => id === me.id || isBot(id)) && S.players.every(p => p.id === me.id || p.bot || isBot(p.id)); }; // 房间里只有我 + 电脑：不用网络
  function zjSave(fn) { // 一个人玩：直接改自己手机的状态（不碰服务器）；有别人：照常 save
    if (!zjLocal()) return saveSure(fn, () => role === 'host'); // 都是房主记的（谁倒下、这局结束）：断网要再试，不然这局会卡住
    const next = JSON.parse(JSON.stringify(S)); if (fn(next) === false) return Promise.resolve(false);
    S = next; render(); return Promise.resolve(true);
  }
  const zjSend = m => { if (!zjLocal()) bcast(m); };
  function zjNow(m) { if (zjLocal()) return; bcast(m); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 开枪 / 打中：不排队，马上送出去
  const zjOf = id => (!zj ? null : id === me.id ? zj.me : zj.bots[id] || zj.pos[id]);
  const zjKey = (g, id) => (g.team ? String(g.team[id]) : id);
  const zjFoe = (G, a, b) => a !== b && !(G.team && G.team[a] != null && G.team[a] === G.team[b]);
  const zjAlive = (G, id) => G.ids.includes(id) && !(G.dead || {})[id] && !(zj && zj.dead[id]);
  const zjEye = p => (p.y || 0) + (p.kn ? 0.45 : p.c ? ZJ.CEYE : ZJ.EYE);
  const zjKn = (G, id) => !!zj && !(G.dead || {})[id] && (zj.kn[id] === 1 || (zj.kn[id] !== 0 && !!(G.kn || {})[id])); // 倒地（组队才有）：还没死，等队友救
  const zjUp = (G, id) => zjAlive(G, id) && !zjKn(G, id); // 站着（能打、能救人）
  const zjChest = p => (p.y || 0) + (p.kn ? 0.3 : p.c ? 0.65 : 1.1);
  const zjDir = (yaw, p) => [-Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p)];
  const zjName = id => (id === me.id ? '你' : pname(id));
  const zjSide = (G, t) => { const ids = G.ids.filter(id => G.team && G.team[id] === +t); return ids.length === 1 ? zjName(ids[0]) : ZJ_TN[+t]; }; // 对狙 1 对 1：直接写名字
  const zjWin = G => ({ 1: 1, 3: 2, 5: 3 })[G.best] || 2; // 几局几胜
  const zjNum = (v, d) => +(+v).toFixed(d);
  const zjVfov = (W, H) => clamp(2 * Math.atan(Math.tan(ZJ.HFOV * Math.PI / 360) / (W / H)) * 180 / Math.PI, 50, 92); // 没开镜：直的手机也看得够宽
  const zjHfov = (W, H) => 2 * Math.atan(Math.tan(zjVfov(W, H) * Math.PI / 360) * W / H); // 弧度
  // ── 地图：每台手机用 mseed 算出一样的岛（整场同一张，出生点每局换）──
  function zjHouse(M, b, r) { // 房子：四面墙（一个门、一个窗）、中间一道有门口的墙、屋顶；外面一道楼梯可以上屋顶
    const T = 0.3, H = 3, RF = H - 0.25, x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, out = M.box2;
    const bx = (ax0, az0, ax1, az1, y0, y1, k) => out.push({ x: (ax0 + ax1) / 2, z: (az0 + az1) / 2, w: ax1 - ax0, d: az1 - az0, y0, h: y1, k });
    const seg = (alongX, a0, a1, c0, gaps) => { const put = (p, q, y0, y1) => { if (q - p < 0.05 || y1 - y0 < 0.05) return; alongX ? bx(p, c0, q, c0 + T, y0, y1, 'hw') : bx(c0, p, c0 + T, q, y0, y1, 'hw'); };
      let p = a0; for (const g of gaps.sort((u, v) => u.c - v.c)) { const gs = g.c - g.w / 2, ge = g.c + g.w / 2; put(p, gs, 0, RF); if (g.lo > 0) put(gs, ge, 0, g.lo); put(gs, ge, g.hi, RF); p = ge; } put(p, a1, 0, RF); };
    const wide = b.w >= b.d, pick = (side, gw) => { const ax = side < 2, a0 = ax ? x0 : z0, a1 = ax ? x1 : z1, mid = ax ? b.x : b.z, div = wide === ax; for (let k = 0; k < 30; k++) { const c = a0 + 1 + gw / 2 + r() * Math.max(0.01, a1 - a0 - 2 - gw); if (!div || Math.abs(c - mid) > gw / 2 + 0.6) return c; } return a0 + 1 + gw / 2; };
    const ds = Math.floor(r() * 4), ws = ds ^ 1, ss = (ds < 2 ? [2, 3] : [0, 1])[Math.floor(r() * 2)], gp = { [ds]: [{ c: pick(ds, 1.4), w: 1.4, lo: 0, hi: 2.2 }], [ws]: [{ c: pick(ws, 1.3), w: 1.3, lo: 1, hi: 1.9 }] }; // 门、对面一个窗
    seg(true, x0, x1, z0, gp[0] || []); seg(true, x0, x1, z1 - T, gp[1] || []); seg(false, z0 + T, z1 - T, x0, gp[2] || []); seg(false, z0 + T, z1 - T, x1 - T, gp[3] || []);
    if (wide) seg(false, z0 + T, z1 - T, b.x - T / 2, [{ c: z0 + T + 1.3 + r() * Math.max(0.01, b.d - 2 * T - 2.6), w: 1.2, lo: 0, hi: 2.2 }]); else seg(true, x0 + T, x1 - T, b.z - T / 2, [{ c: x0 + T + 1.3 + r() * Math.max(0.01, b.w - 2 * T - 2.6), w: 1.2, lo: 0, hi: 2.2 }]); // 里面两个房间
    bx(x0, z0, x1, z1, RF, H, 'rf'); // 屋顶（站得上去）
    const ax = ss < 2, a0 = (ax ? x0 : z0) + 0.2, a1 = (ax ? x1 : z1) - 0.2, L = (a1 - a0) / 6, up = r() < 0.5, c0 = ss === 0 ? z0 - 1 : ss === 1 ? z1 : ss === 2 ? x0 - 1 : x1; // 楼梯：6 级，每级 0.5 米
    for (let i = 0; i < 6; i++) { const p = up ? a0 + i * L : a1 - (i + 1) * L; ax ? bx(p, c0, p + L, c0 + 1, 0, 0.5 * (i + 1), 'st') : bx(c0, p, c0 + 1, p + L, 0, 0.5 * (i + 1), 'st'); }
    const f = up ? a0 + L / 2 : a1 - L / 2, dir = up ? 1 : -1; b.st = ax ? { x: f, z: c0 + 0.5, dx: dir, dz: 0 } : { x: c0 + 0.5, z: f, dx: 0, dz: dir }; b.door = ds; const dc = gp[ds][0].c; b.dp = ds === 0 ? [dc, z0, 0, -1] : ds === 1 ? [dc, z1, 0, 1] : ds === 2 ? [x0, dc, -1, 0] : [x1, dc, 1, 0]; // 门口在哪里、朝外
  }
  const zjBounds = o => { o.y0 = o.y0 || 0; o.x0 = o.x - o.w / 2; o.x1 = o.x + o.w / 2; o.z0 = o.z - o.d / 2; o.z1 = o.z + o.d / 2; };
  function zjMap(seed) {
    const r = rng32(seed), rr = (a, b) => a + r() * (b - a), M = { rocks: [], walls: [], blds: [], trees: [], grass: [], box2: [] };
    const taken = () => [...M.rocks.map(o => [o.x, o.z, o.r]), ...M.trees.map(o => [o.x, o.z, 0.6]), ...M.blds.map(o => [o.x, o.z, Math.hypot(o.w, o.d) / 2 + 1.3]), ...M.walls.map(o => [o.x, o.z, Math.max(o.w, o.d) / 2])];
    const pt = rad => { for (let k = 0; k < 80; k++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (zj.E - rad - 5), x = Math.cos(a) * d, z = Math.sin(a) * d; if (taken().every(([a2, b2, c2]) => Math.hypot(x - a2, z - b2) > rad + c2 + 2.5)) return [x, z]; } return null; };
    for (let i = 0; i < 7; i++) { const w = rr(6.5, 10), d = rr(5.5, 8), p = pt(Math.hypot(w, d) / 2 + 2.3); if (p) { const b = { x: p[0], z: p[1], w, d, h: 3, b: 1 }; M.blds.push(b); zjHouse(M, b, r); } }
    for (let i = 0; i < 18; i++) { const L = rr(3, 7), hz = r() < 0.5, p = pt(L / 2 + 0.5); if (p) M.walls.push({ x: p[0], z: p[1], w: hz ? L : 0.5, d: hz ? 0.5 : L, h: 1.25, k: 'w' }); }
    for (let i = 0; i < 28; i++) { const rad = rr(0.9, 2.6), p = pt(rad); if (p) M.rocks.push({ x: p[0], z: p[1], r: rad, a: r() * 6.28 }); }
    for (let i = 0; i < 24; i++) { const p = pt(0.8); if (p) M.trees.push({ x: p[0], z: p[1], h: rr(4.5, 7.5) }); }
    for (let i = 0; i < 12; i++) { const rad = rr(3.5, 6.5), a = r() * Math.PI * 2, d = Math.sqrt(r()) * (zj.E - rad - 6); M.grass.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: rad }); } // 草可以跟别的叠在一起
    [...M.walls, ...M.blds, ...M.box2].forEach(zjBounds);
    M.box = M.walls.concat(M.box2); return M;
  }
  function zjDuelMap(seed) { // ⚔️ 对狙：小一点、两边一样（先摆一半，再转 180 度抄到另一边）
    const r = rng32(seed), rr = (a, b) => a + r() * (b - a), M = { rocks: [], walls: [], blds: [], trees: [], grass: [], box2: [] }, E = zj.E, sz = E - 14;
    const taken = () => [...M.rocks.map(o => [o.x, o.z, o.r]), ...M.trees.map(o => [o.x, o.z, 0.6]), ...M.blds.map(o => [o.x, o.z, Math.hypot(o.w, o.d) / 2 + 1.3]), ...M.walls.map(o => [o.x, o.z, Math.max(o.w, o.d) / 2])];
    const pt = (rad, z0, z1, xs) => { for (let k = 0; k < 150; k++) { const x = rr(-xs, xs), z = rr(z0, z1); if (Math.hypot(x, z) > E - rad - 3 || Math.hypot(x, z - sz) < rad + 6) continue; if (taken().every(([a2, b2, c2]) => Math.hypot(x - a2, z - b2) > rad + c2 + 2.5)) return [x, z]; } return null; };
    for (let i = 0; i < 2; i++) { const w = rr(6.5, 8.5), d = rr(5.5, 7), p = pt(Math.hypot(w, d) / 2 + 2.3, 16, 34, 30); if (p) { const b = { x: p[0], z: p[1], w, d, h: 3, b: 1 }; M.blds.push(b); zjHouse(M, b, r); } }
    for (let i = 0; i < 7; i++) { const L = rr(3, 6), hz = r() < 0.7, p = pt(L / 2 + 0.5, 5, 40, 36); if (p) M.walls.push({ x: p[0], z: p[1], w: hz ? L : 0.5, d: hz ? 0.5 : L, h: 1.25, k: 'w' }); }
    for (let i = 0; i < 8; i++) { const rad = rr(0.9, 2.3), p = pt(rad, 4.5, 46, 42); if (p) M.rocks.push({ x: p[0], z: p[1], r: rad, a: r() * 6.28 }); }
    for (let i = 0; i < 5; i++) { const p = pt(0.8, 10, 48, 44); if (p) M.trees.push({ x: p[0], z: p[1], h: rr(4.5, 7) }); }
    for (let i = 0; i < 3; i++) M.grass.push({ x: rr(-30, 30), z: rr(8, 38), r: rr(3.5, 5.5) });
    for (const k of Object.keys(M)) M[k] = M[k].concat(M[k].map(o => ({ ...o, x: -o.x, z: -o.z, a: (o.a || 0) + Math.PI, ...(o.st ? { st: { x: -o.st.x, z: -o.st.z, dx: -o.st.dx, dz: -o.st.dz } } : {}), ...(o.dp ? { dp: o.dp.map(v => -v) } : {}) })));
    [...M.walls, ...M.blds, ...M.box2].forEach(zjBounds);
    M.box = M.walls.concat(M.box2); return M;
  }
  function zjFreeAt(x, z, rad) { const M = zj.map; if (Math.hypot(x, z) > zj.E - rad) return false; for (const o of M.rocks) if (Math.hypot(x - o.x, z - o.z) < o.r + rad) return false; for (const o of M.trees) if (Math.hypot(x - o.x, z - o.z) < 0.45 + rad) return false; for (const o of M.box) if ((o.y0 || 0) < 1.8 && x > o.x0 - rad && x < o.x1 + rad && z > o.z0 - rad && z < o.z1 + rad) return false; return true; } // 屋顶不算（下面可以站）
  const zjPush = (b, x, z, m) => { let dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz); if (d < m) { if (d < 1e-4) { dx = 1; dz = 0; d = 1; } b.x = x + dx / d * m; b.z = z + dz / d * m; } };
  const zjRockH = (o, d) => (d < o.r ? o.r * 0.45 + Math.sqrt(o.r * o.r - d * d) * 0.9 : 0); // 石头上面站的高度
  function zjGnd(x, z, y) { // 脚下最高的地方（不高过一级台阶）
    let g = 0; const M = zj.map, lim = y + ZJ.STEP;
    for (const o of M.box) if (o.h > g && o.h <= lim && x > o.x0 - 0.15 && x < o.x1 + 0.15 && z > o.z0 - 0.15 && z < o.z1 + 0.15) g = o.h;
    for (const o of M.rocks) { const d = Math.hypot(x - o.x, z - o.z); if (d < o.r) { const h = zjRockH(o, d); if (h > g && h <= lim) g = h; } }
    return g;
  }
  const zjHeadOk = (x, z, y) => !zj.map.box.some(o => o.y0 > y + 0.05 && o.y0 < y + 1.8 && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); // 头上有没有东西
  function zjMoveV(b, dt) { // 跳 / 掉下来 / 走上台阶
    const g = zjGnd(b.x, b.z, b.y || 0); b.y = b.y || 0;
    if (b.vy || b.y > g + 0.001) { b.vy = (b.vy || 0) - ZJ.GRAV * dt; b.y += b.vy * dt; if (b.vy > 0 && !zjHeadOk(b.x, b.z, b.y)) b.vy = 0; if (b.y <= g) { b.y = g; b.vy = 0; } }
    else b.y = g;
  }
  const zjOnGnd = b => !b.vy && (b.y || 0) <= zjGnd(b.x, b.z, b.y || 0) + 0.01;
  function zjJump(b) { if (!b || b.kn || !zjOnGnd(b)) return false; b.vy = ZJ.JUMP; b.c = 0; return true; }
  function zjCollide(b) {
    const R = ZJ.PR, M = zj.map, y = b.y || 0, air = !!b.vy;
    for (const o of M.rocks) {
      const top = zjRockH(o, o.r * 0.75); if (y >= top - 0.06 || top - y <= ZJ.STEP) continue; // 站在上面 / 低到可以走上去
      const d = Math.hypot(b.x - o.x, b.z - o.z); if (d >= o.r + R) continue;
      if (air && top - y <= ZJ.CLIMB && zjHeadOk(b.x, b.z, top)) { const k = (o.r * 0.6) / (d || 1); b.x = o.x + (b.x - o.x) * k; b.z = o.z + (b.z - o.z) * k; b.y = zjRockH(o, o.r * 0.6); b.vy = 0; continue; } // 爬上去
      zjPush(b, o.x, o.z, o.r + R);
    }
    for (const o of M.trees) zjPush(b, o.x, o.z, 0.45 + R);
    for (const o of M.box) {
      if (y >= o.h - 0.06 || y + 1.75 <= o.y0 || (o.h - y <= ZJ.STEP && o.y0 <= y + 0.05)) continue; // 在上面 / 在下面（门口）/ 一级台阶
      const cx = clamp(b.x, o.x0, o.x1), cz = clamp(b.z, o.z0, o.z1), dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue;
      if (air && o.y0 <= y + 0.05 && o.h - y <= ZJ.CLIMB) { const nx = clamp(b.x, o.x0 + 0.12, o.x1 - 0.12), nz = clamp(b.z, o.z0 + 0.12, o.z1 - 0.12); if (zjHeadOk(nx, nz, o.h)) { b.x = nx; b.z = nz; b.y = o.h; b.vy = 0; continue; } } // 跳起来碰到矮墙 = 翻上去
      if (d > 1e-4) { b.x = cx + dx / d * R; b.z = cz + dz / d * R; continue; }
      const l = b.x - o.x0, rt = o.x1 - b.x, t = b.z - o.z0, bt = o.z1 - b.z, mn = Math.min(l, rt, t, bt); if (mn === l) b.x = o.x0 - R; else if (mn === rt) b.x = o.x1 + R; else if (mn === t) b.z = o.z0 - R; else b.z = o.z1 + R;
    }
    const d = Math.hypot(b.x, b.z); if (d > zj.E) { b.x *= zj.E / d; b.z *= zj.E / d; }
  }
  const zjInGrass = (x, z) => zj.map.grass.some(g => Math.hypot(x - g.x, z - g.z) < g.r);
  // ── 子弹 / 视线：射线打到什么 ──
  function zjSlab(o, d, x0, y0, z0, x1, y1, z1) { let tn = -1e9, tf = 1e9; const lo = [x0, y0, z0], hi = [x1, y1, z1]; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return null; continue; } let a = (lo[i] - o[i]) / d[i], b = (hi[i] - o[i]) / d[i]; if (a > b) { const t = a; a = b; b = t; } if (a > tn) tn = a; if (b < tf) tf = b; if (tn > tf) return null; } return tf < 0 ? null : Math.max(0, tn); }
  function zjCyl(o, d, cx, cz, r, y0, y1) { // 竖的圆柱（树干、身体）
    const ox = o[0] - cx, oz = o[2] - cz, a = d[0] * d[0] + d[2] * d[2]; if (a < 1e-9) return null;
    const b = ox * d[0] + oz * d[2], c = ox * ox + oz * oz - r * r, h = b * b - a * c; if (h < 0) return null;
    const t = (-b - Math.sqrt(h)) / a; if (t < 0) return null; const y = o[1] + d[1] * t; return y >= y0 && y <= y1 ? t : null;
  }
  function zjRayCover(o, d, maxT) { // 地板、石头、矮墙、房子、树干：最近挡住的距离
    let t = maxT; const M = zj.map;
    if (d[1] < -1e-6) { const tg = -o[1] / d[1]; if (tg < t) t = tg; }
    for (const s of M.rocks) { const ox = o[0] - s.x, oy = o[1] - s.r * 0.45, oz = o[2] - s.z, b = ox * d[0] + oy * d[1] + oz * d[2], c = ox * ox + oy * oy + oz * oz - s.r * s.r, h = b * b - c; if (h > 0) { const tt = -b - Math.sqrt(h); if (tt > 0 && tt < t) t = tt; } }
    for (const q of M.box) { const tt = zjSlab(o, d, q.x0, q.y0, q.z0, q.x1, q.h, q.z1); if (tt != null && tt < t) t = tt; }
    for (const tr of M.trees) { const tt = zjCyl(o, d, tr.x, tr.z, 0.35, 0, 3.2); if (tt != null && tt < t) t = tt; }
    return t;
  }
  function zjHitP(o, d, p, maxT) { // 打到一个人：头 = 球、身体 = 竖圆柱（判定故意大一点，好打中）；倒地的人趴着
    const py = p.y || 0, hy = py + (p.kn ? 0.32 : p.c ? 1.1 : 1.62), top = py + (p.kn ? 0.5 : p.c ? 0.92 : 1.42); let best = null;
    const ox = o[0] - p.x, oy = o[1] - hy, oz = o[2] - p.z, b = ox * d[0] + oy * d[1] + oz * d[2], h = b * b - (ox * ox + oy * oy + oz * oz - 0.27 * 0.27);
    if (h > 0) { const t = -b - Math.sqrt(h); if (t > 0 && t < maxT) best = { t, hd: 1 }; }
    const tb = zjCyl(o, d, p.x, p.z, p.kn ? 0.5 : 0.42, py, top); if (tb != null && tb < maxT && (!best || tb < best.t - 0.05)) best = { t: tb, hd: 0 };
    return best;
  }
  function zjRay(G, by, o, d) { // 一枪：先看墙，再看人（同队穿过去）
    let t = zjRayCover(o, d, ZJ.RANGE), hit = null, hd = 0;
    for (const id of G.ids) { if (!zjFoe(G, by, id) || !zjAlive(G, id)) continue; const p = zjOf(id); if (!p) continue; const r = zjHitP(o, d, p, t); if (r) { t = r.t; hit = id; hd = r.hd; } }
    return { t, hit, hd };
  }
  function zjLOS(a, b) { // a 的眼睛看不看得到 b（头或胸口）
    const o = [a.x, zjEye(a), a.z], by = b.y || 0;
    for (const y of b.kn ? [0.45, 0.2] : [b.c ? 1.05 : 1.55, b.c ? 0.7 : 1.15]) { const dx = b.x - o[0], dy = by + y - o[1], dz = b.z - o[2], L = Math.hypot(dx, dy, dz); if (L < 0.01) return true; if (zjRayCover(o, [dx / L, dy / L, dz / L], L) >= L - 0.05) return true; }
    return false;
  }
  function zjSmokeHit(o, e) { // 这条线有没有穿过烟雾
    for (const c of zj.smokes || []) { const r = c.r * 0.85; if (r < 0.5) continue; const dx = e[0] - o[0], dy = e[1] - o[1], dz = e[2] - o[2], L2 = dx * dx + dy * dy + dz * dz || 1, k = clamp(((c.x - o[0]) * dx + (c.y - o[1]) * dy + (c.z - o[2]) * dz) / L2, 0, 1), qx = o[0] + dx * k - c.x, qy = o[1] + dy * k - c.y, qz = o[2] + dz * k - c.z; if (qx * qx + qy * qy * 2.2 + qz * qz < r * r) return true; }
    return false;
  }
  function zjSeen(G, viewer, id) { // 画面上 / 电脑 看不看得到：躲在草里蹲着、离 14 米以上、没开枪 → 看不到；被墙挡住也看不到
    if (id === viewer || !zjFoe(G, viewer, id)) return true;
    const a = zjOf(viewer), b = zjOf(id); if (!a || !b) return false;
    if (b.c && !(b.rev > 0) && zjInGrass(b.x, b.z) && Math.hypot(a.x - b.x, a.z - b.z) > ZJ.GRASS_SEE) return false;
    if (zj.smokes && zj.smokes.length && Math.hypot(a.x - b.x, a.z - b.z) > 2.5 && zjSmokeHit([a.x, zjEye(a), a.z], [b.x, zjChest(b), b.z])) return false; // 烟雾挡住
    return zjLOS(a, b);
  }
  // ── 安全圈：每局的圈心每台手机算得一样 ──
  function zjZones(G) {
    const k = G.seed + ':' + G.round; if (zj.zk === k) return zj.zs;
    const r = rng32((G.seed ^ Math.imul(G.round, 2654435761)) >>> 0); let cx = 0, cz = 0, cr = zj.E; const out = [{ x: 0, z: 0, r: zj.E }];
    if (zj.duel) { ZJ_ZD.forEach(([, , nr]) => out.push({ x: 0, z: 0, r: nr })); zj.zk = k; zj.zs = out; return out; } // 对狙：圈心不动，两边公平
    for (const [, , nr] of ZJ_Z) { const a = r() * 6.283, d = r() * Math.max(0, cr - nr) * 0.85; cx += Math.cos(a) * d; cz += Math.sin(a) * d; cr = nr; out.push({ x: cx, z: cz, r: nr }); }
    zj.zk = k; zj.zs = out; return out;
  }
  function zjZoneAt(G, el) { // 现在的圈：中心、半径、圈外每秒扣多少、下一圈、还有几秒开始缩
    const zs = zjZones(G), ZL = zjZL();
    for (let i = 0; i < ZL.length; i++) {
      const [t0, t1, , dmg] = ZL[i], a = zs[i], b = zs[i + 1];
      if (el < t0) return { x: a.x, z: a.z, r: a.r, dmg: i ? ZL[i - 1][3] : 2, next: b, wait: t0 - el, shrink: 0, i };
      if (el < t1) { const k = (el - t0) / (t1 - t0); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, r: a.r + (b.r - a.r) * k, dmg, next: b, wait: 0, left: t1 - el, shrink: 1, i }; }
    }
    const a = zs[zs.length - 1]; return { x: a.x, z: a.z, r: a.r, dmg: ZL[ZL.length - 1][3], next: null, wait: 0, shrink: 0, i: ZL.length };
  }
  const zjOutside = (z, p) => Math.hypot(p.x - z.x, p.z - z.z) > z.r;
  function zjSpawns(G) { // 每局的出生点：大家离远一点；组队 = 同队落在一起
    const r = rng32((G.seed + G.round * 7919) >>> 0), out = {}, used = [];
    if (zj.duel && G.team) { // 对狙：红队在北边、蓝队在南边，排一排面向对面
      [0, 1].forEach(t => { const ids = G.ids.filter(id => G.team[id] === t), zz = (t ? -1 : 1) * (zj.E - 14); ids.forEach((id, i) => { const x0 = (i - (ids.length - 1) / 2) * 9; let p = null; for (let k = 0; k < 200 && !p; k++) { const x = x0 + (k ? (r() - 0.5) * (2 + k * 0.3) : 0), z = zz + (k ? (r() - 0.5) * (2 + k * 0.15) : 0); if (zjFreeAt(x, z, 1.2)) p = [x, z]; } p = p || [x0, zz]; out[id] = { x: p[0], z: p[1], yaw: Math.atan2(p[0], p[1]) }; }); });
      return out;
    }
    const base = G.team ? [0, 1].map(t => { const a = r() * 6.283 + t * Math.PI; return [Math.cos(a) * 52, Math.sin(a) * 52]; }) : null;
    G.ids.forEach(id => {
      let p = null;
      for (let k = 0; k < 240 && !p; k++) {
        let x, z; if (base && G.team[id] != null) { const b = base[G.team[id]]; x = b[0] + (r() - 0.5) * 22; z = b[1] + (r() - 0.5) * 22; } else { const a = r() * 6.283, d = 18 + Math.sqrt(r()) * 72; x = Math.cos(a) * d; z = Math.sin(a) * d; }
        if (zjFreeAt(x, z, 1.2) && used.every(([a, b]) => Math.hypot(a - x, b - z) > (k > 180 ? 4 : base ? 4 : 24))) p = [x, z];
      }
      p = p || [0, 0]; used.push(p); out[id] = { x: p[0], z: p[1], yaw: Math.atan2(p[0], p[1]) }; // 面向岛中间
    });
    return out;
  }
  function zjItemsFor(G) { // 每局地上的道具（位置用种子算，每台手机一样）
    const r = rng32((G.seed * 3 + G.round * 104729) >>> 0), out = [];
    if (zj.duel) { for (const ty of ['heal', 'armor']) for (let i = 0; i < 300; i++) { const x = (r() - 0.5) * 60, z = 12 + r() * 22; if (zjFreeAt(x, z, 1) && zjFreeAt(-x, -z, 1) && out.every(o => Math.hypot(o.x - x, o.z - z) > 8)) { out.push({ i: out.length, ty, x, z }, { i: out.length + 1, ty, x: -x, z: -z }); break; } }
      for (const ty of ['frag', 'smoke']) for (let i = 0; i < 300; i++) { const x = (r() - 0.5) * 50, z = 8 + r() * 26; if (zjFreeAt(x, z, 1) && zjFreeAt(-x, -z, 1) && out.every(o => Math.hypot(o.x - x, o.z - z) > 6)) { out.push({ i: out.length, ty, x, z }, { i: out.length + 1, ty, x: -x, z: -z }); break; } } return out; } // 对狙：两边各一个 🩹 🛡️ 💣 💨 // 对狙：两边各一个 🩹、一个 🛡️
    for (const b of zj.map.blds.slice(0, 5)) { const c = [[0.25, 0.25], [-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25]].map(([u, v]) => [b.x + u * b.w, b.z + v * b.d]).find(([x, z]) => zjFreeAt(x, z, 0.7)); if (c) out.push({ i: out.length, ty: ZJ_IK[out.length % ZJ_IK.length], x: c[0], z: c[1] }); } // 屋子里面也有道具
    for (let i = 0; out.length < ZJ.ITEMS && i < 300; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 85, x = Math.cos(a) * d, z = Math.sin(a) * d; if (zjFreeAt(x, z, 1) && out.every(o => Math.hypot(o.x - x, o.z - z) > 12)) out.push({ i: out.length, ty: ZJ_IK[out.length % ZJ_IK.length], x, z }); }
    { const q = zjZones(G)[2]; for (let i = 0; i < 200; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * Math.min(q.r * 0.6, 24), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (zjFreeAt(x, z, 1.4)) { out.push({ i: out.length, ty: 'box', x, z, at: ZJ.DROP }); break; } } } // 📦 空投：掉在第二圈里面
    return out;
  }
  // ── 喊话、记仇、尖叫鸡、大鸭子、空投、结束称号 ──
  const zjSay = (h, ms, lv) => { const now = performance.now(), n = zj.note; if (n && n.t > now && n.lv > (lv || 0)) return; zj.note = { h, t: now + (ms || 1500), lv: lv || 0 }; };
  const zjNm = id => { const n = pname(id); return esc(n.length > 6 ? n.slice(0, 6) + '…' : n); };
  const zjS = (id, k, n) => { if (!zj || role !== 'host' || !id) return; const o = zj.st[id] || (zj.st[id] = {}); o[k] = (o[k] || 0) + (n || 1); }; // 房主记的小事（结束时的称号用）
  const zjSideOf = p => { const m = zj.me, a = Math.atan2(-(p.x - m.x), -(p.z - m.z)), q = Math.atan2(Math.sin(a - m.yaw), Math.cos(a - m.yaw)); return Math.abs(q) < 0.6 ? '前面' : Math.abs(q) > 2.4 ? '后面' : q > 0 ? '左边' : '右边'; };
  const zjItOn = (it, el) => !it.at || el >= it.at + ZJ.DROPF; // 空投：落地才捡得到
  const zjKos = (G, id) => Object.entries(G.dead || {}).filter(([k, d]) => d && d.by === id && k !== id).length;
  const zjBoss = G => (G.team ? null : G.ids.find(id => zjAlive(G, id) && zjKos(G, id) >= 3) || null); // 👑 这一局打倒 3 个的人：地图看得到他
  const zjDuck = (G, el) => { const a = (G.seed % 628) / 100 + el * 0.03, q = zj.R + 17; return { x: Math.cos(a) * q, y: 1.9, z: Math.sin(a) * q, a }; }; // 🦆 绕着岛慢慢游
  function zjDuckHit(G, o, d, t) { const k = zjDuck(G, zjEl(G)), x = k.x - o[0], y = k.y - o[1], z = k.z - o[2], b = x * d[0] + y * d[1] + z * d[2]; if (b <= 0 || x * x + y * y + z * z - b * b > 9) return 0; return b - 3 < zjRayCover(o, d, b) + 25 && zjRayCover(o, d, b) >= Math.min(b - 3, zjEdgeT(o, d)) - 0.5 ? b - 2 : 0; }
  const zjEdgeT = (o, d) => { const a = d[0] * d[0] + d[2] * d[2], b = o[0] * d[0] + o[2] * d[2], c = o[0] * o[0] + o[2] * o[2] - (zj.R + 3) * (zj.R + 3); return a < 1e-6 ? 1e9 : (-b + Math.sqrt(Math.max(0, b * b - a * c))) / a; }; // 走到岛边有多远（岛上没被挡住 = 打得到海上）
  function zjHostDuck(G, id) { if (!zjUp(G, id)) return; const again = zj.dkG[id] === G.round; zj.dkG[id] = G.round; if (!again) zj.ar[id] = ZJ.AR; const m = { t: 'zjdk', id, ar: zj.ar[id] || 0, ...(again ? { rp: 1 } : {}) }; zjS(id, 'dk'); zjOnDuck(m); zjNow(m); }
  function zjOnDuck(m) { if (!zj || !zjG()) return; zj.ar[m.id] = m.ar; zj.dkT = performance.now(); sfx.quack(); const I = m.id === me.id; if (m.rp) { const p = zjOf(m.id); if (p) p.rev = 4; zj.ckT[m.id] = performance.now() + 4000; zjSay(I ? '🦆 鸭子生气了，告诉大家你在哪！' : `🦆 鸭子生气了：${zjNm(m.id)} 在那边！`, 1900, 1); } else { if (I) sfx.ok(); zjSay(I ? '🦆 嘎！大鸭子送你一件 🛡️' : `🦆 ${zjNm(m.id)} 打中大鸭子，拿到 🛡️`, 1700, 1); } }
  function zjChk(by, to) { // 🐔 倒下的人丢尖叫鸡：4 秒内大家都看得到他
    const G = zjG(), now = performance.now(); if (!zj || !G || G.ph !== 'play' || !G.ids.includes(by) || zjAlive(G, by) || !zjAlive(G, to) || (zj.ckT[to] || 0) > now) return false;
    zj.ckT[to] = now + ZJ.CKT * 1000; const p = zjOf(to); if (p) { p.rev = Math.max(p.rev || 0, ZJ.CKT); p.scT = now + 1800; } zjS(by, 'ck'); sfx.quack(); setTimeout(() => { if (zj) sfx.quack(); }, 260);
    zjSay(to === me.id ? `🐔 ${zjNm(by)} 丢尖叫鸡给你！大家看得到你` : by === me.id ? `🐔 丢中了！大家看得到 ${zjNm(to)}` : `🐔 ${zjNm(by)} 把尖叫鸡丢给 ${zjNm(to)}`, 1900, to === me.id ? 2 : 0); if (to === me.id) fx.vib([60, 40, 60]); return true;
  }
  function zjThrowChk() { const G = zjG(), now = performance.now(), to = G && zjSpec(G); if (!to || zjAlive(G, me.id) || !G.ids.includes(me.id) || zj.ckN > now) return false; if (!zjFoe(G, me.id, to)) { fx.toast('这是队友，换一个人'); return false; } if (!zjChk(me.id, to)) { fx.toast('他头上已经有一只了'); return false; } zj.ckN = now + ZJ.CKC; zjNow({ t: 'zjc', by: me.id, to }); return true; }
  function zjSpec(G) { // 倒下 / 旁观：跟着谁看（先看打倒你的人）
    const L = G.ids.filter(id => zjAlive(G, id)); if (!L.length) return null; if (zj.sp && L.includes(zj.sp)) return zj.sp; const d = (G.dead || {})[me.id], by = d && d.by; zj.spc = null;
    return (zj.sp = by && L.includes(by) ? by : L.find(id => G.team && !zjFoe(G, me.id, id)) || L.find(id => !isBot(id)) || L[0]);
  }
  function zjSpNext() { const G = zjG(); if (!G) return; const L = G.ids.filter(id => zjAlive(G, id)), i = L.indexOf(zjSpec(G)); if (L.length) { zj.sp = L[(i + 1) % L.length]; zj.spc = null; } }
  function zjHelp(g) { // 上一局先倒的（组队 = 落后那队）：下一局开始就有护甲
    if (g.team) { const w = [0, 1].map(t => (g.wins || {})[t] || 0), d = w[0] - w[1]; return Math.abs(d) >= (g.kind === 'duel' ? 2 : 1) ? g.ids.filter(id => g.team[id] === (d > 0 ? 1 : 0)) : []; }
    return Object.entries(g.dead || {}).filter(([, d]) => d && d.n > 1).sort((a, b) => b[1].n - a[1].n).slice(0, g.ids.length > 4 ? 2 : 1).map(x => x[0]);
  }
  function zjFunL(g) { // 结束时每个人一句
    const s = (id, k) => ((zj && zj.st[id]) || {})[k] || 0;
    return rcFun(g.ids, [[id => s(id, 'self'), 1, () => '🤦 被自己丢的雷炸到'], [id => s(id, 'dk'), 2, (id, n) => `🦆 跟大鸭子有仇，打了它 ${n} 次`], [id => s(id, 'hd'), 2, (id, n) => `💥 爆头 ${n} 次，专挑脸打`], [id => (g.bh || {})[id], 55, (id, n) => `🔭 ${Math.round(n)} 米外也打得到`], [id => g.ko[id], 4, (id, n) => `👑 打倒 ${n} 个，大家看到他就跑`], [id => s(id, 'nd'), 1, (id, n) => `💣 丢雷丢倒 ${n} 个`], [id => s(id, 'ck'), 2, (id, n) => `🐔 倒了还丢 ${n} 只尖叫鸡`], [id => s(id, 'fog'), 1, (id, n) => (n > 1 ? `🌫️ 被雾吞了 ${n} 次` : '🌫️ 忘记跑圈，被雾吞了')], [id => s(id, 'fst'), 2, (id, n) => `🐣 ${n} 局都是第一个倒`], [id => s(id, 'miss'), 6, (id, n) => `💨 打了 ${n} 枪空气`], [id => s(id, 'box'), 1, () => '📦 抢空投第一名'], [id => s(id, 'hit'), 4, (id, n) => `😵 中了 ${n} 枪，活动靶`], [id => s(id, 'it'), 3, (id, n) => `🎒 捡了 ${n} 样东西`], [id => g.ko[id], 1, (id, n) => `🎯 打倒 ${n} 个`], [id => s(id, 'dk'), 1, () => '🦆 大鸭子的朋友'], [id => s(id, 'fst'), 1, () => '🐣 有一局第一个倒']], (id, i) => ['🏝️ 来岛上度假的', '🌴 躲得很好，没人记得他', '🧘 枪都没响过', '🍃 在草里睡着了'][i % 4]);
  }
  // ── 开局 / 每局 ──
  function zjBody(sp) { return { x: sp.x, z: sp.z, y: 0, vy: 0, inv: { frag: 0, smoke: 0 }, yaw: sp.yaw, pitch: 0, c: 0, mag: ZJ.MAG, bolt: 0, rl: 0, sc: 0, scoped: false, hold: 0, walk: 0, rev: 0, mv: 0, kick: 0 }; }
  // ── 🌀 陀螺仪瞄准：用手机背面朝的方向（转手机 = 左右，抬 / 压手机 = 上下）；只算「变了多少」，所以手指拖照样可以叠上去 ──
  function zjDevDir(al, be, ga) { // W3C 的 alpha / beta / gamma → 背面镜头朝的方向（东、北、上）
    const D = Math.PI / 180, cA = Math.cos(al * D), sA = Math.sin(al * D), cB = Math.cos(be * D), sB = Math.sin(be * D), cG = Math.cos(ga * D), sG = Math.sin(ga * D);
    const vx = -(cA * sG + cG * sA * sB), vy = -(sA * sG - cA * cG * sB), vz = -(cB * cG);
    return { h: Math.atan2(vx, vy), p: Math.asin(clamp(vz, -1, 1)) };
  }
  function zjGyroOn() {
    if (!zj) return; zjGyroOff(); zj.gyroOk = 0; zj.gyroFail = 0; zj.gyroPrev = null;
    zj.gyroL = e => {
      if (!zj || e.alpha == null || e.beta == null) return; zj.gyroOk = 1; zj.gyroFail = 0; const v = zjDevDir(e.alpha, e.beta, e.gamma || 0), pv = zj.gyroPrev; zj.gyroPrev = v;
      const G = zjG(), m = zj.me; if (!pv || !zjSet.gyro || !G || G.ph !== 'play' || !zjAlive(G, me.id) || zj.sheet) return;
      const k = zjSet.sens || 1, dh = Math.atan2(Math.sin(v.h - pv.h), Math.cos(v.h - pv.h)), dp = v.p - pv.p;
      if (Math.abs(v.p) < 1.3 && Math.abs(dh) < 0.6) m.yaw -= dh * k; // 手机平放时方向乱跳：不算
      if (Math.abs(dp) < 0.6) m.pitch = clamp(m.pitch + dp * k, -1.2, 1.2);
    };
    window.addEventListener('deviceorientation', zj.gyroL);
    const z0 = zj; zj.gyroTo = setTimeout(() => { if (zj === z0 && zjSet.gyro && !zj.gyroOk) { zj.gyroFail = 1; fx.toast('读不到陀螺仪，先用手指拖'); zjSheetSync(); } }, 1500); // 1.5 秒没反应 → 用手指拖
  }
  function zjGyroOff() { if (!zj) return; if (zj.gyroL) window.removeEventListener('deviceorientation', zj.gyroL); clearTimeout(zj.gyroTo); zj.gyroL = null; }
  async function zjGyroAsk() { // iPhone 要先问（一定要在按的那一下问）
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') { try { if ((await D.requestPermission()) !== 'granted') { fx.toast('没有给陀螺仪权限，用手指拖就好'); return false; } } catch { fx.toast('没有给陀螺仪权限，用手指拖就好'); return false; } }
    return true;
  }
  function zjRecenter() { if (!zj) return; zj.me.pitch = 0; zj.gyroPrev = null; sfx.tap(); } // 回正：上下回到水平，现在拿手机的方向当正前方
  function zjSheetSync() {
    const q = id => document.getElementById(id); if (!q('zjSheet')) return;
    q('zjOptHold').checked = !!zjSet.hold; if (q('zjOptTp')) q('zjOptTp').checked = !!zjSet.tp; q('zjOptGyro').checked = !!zjSet.gyro; q('zjOptSens').value = zjSet.sens || 1; q('zjSensT').textContent = (+zjSet.sens || 1).toFixed(1) + ' 倍';
    q('zjGyMsg').textContent = zjSet.gyro && zj && zj.gyroFail ? '这台手机读不到陀螺仪，现在用手指拖。' : '';
  }
  function zjPreHTML() { // 准备画面：每台手机自己的设定（陀螺仪、按住开火、第一 / 第三人称）
    const ck = v => (v ? ' checked' : '');
    return `<div class="sn-pre" id="zjPre"><b>⚙️ 你这台手机的设定 <small style="display:inline">（每个人自己选，别人看不到）</small></b><div class="sn-tpw"><button data-zjtp="0" class="${zjSet.tp ? '' : 'on'}">👁️ 第一人称</button><button data-zjtp="1" class="${zjSet.tp ? 'on' : ''}">🎥 第三人称</button></div><label><input type="checkbox" id="zjPreHold"${ck(zjSet.hold)}> ✊ 按住开镜，放手开枪</label><label><input type="checkbox" id="zjPreGyro"${ck(zjSet.gyro)}> 🌀 陀螺仪瞄准（转手机就瞄）</label><label>转手机灵敏度 <input type="range" id="zjPreSens" min="0.5" max="2" step="0.1" value="${+zjSet.sens || 1}"></label><small>游戏里右上角 ⚙️ 也可以改。</small></div>`;
  }
  document.addEventListener('change', e => { const t = e.target; if (!t || !t.id) return; if (t.id === 'zjPreHold') zjSetSave({ hold: t.checked }); if (t.id === 'zjPreSens') zjSetSave({ sens: +t.value }); });
  document.addEventListener('click', e => { const t = e.target; if (!t || !t.closest) return; const b = t.closest('[data-zjtp]'); if (b) { zjSetSave({ tp: b.dataset.zjtp === '1' }); document.querySelectorAll('[data-zjtp]').forEach(x => x.classList.toggle('on', x.dataset.zjtp === (zjSet.tp ? '1' : '0'))); sfx.tap(); return; }
    if (t.id === 'zjPreGyro') { if (!t.checked) { zjSetSave({ gyro: false }); return; } zjGyroAsk().then(ok => { if (ok) zjSetSave({ gyro: true }); else { t.checked = false; zjSetSave({ gyro: false }); } }); } });
  const ZJ_HOW = '<ul class="howl"><li>🏝️ 吃鸡：大家掉在同一个岛上，人手一把狙；圈一直缩，雾里扣血，最后站着的赢</li><li>⚔️ 对狙：两边对打，五局三胜；可以 1 打 2</li><li>左边摇杆走，右边拖着瞄；🔭 开镜、🔥 开枪，爆头一枪倒</li><li>⤴️ 跳：翻过矮墙、跳上石头；房子可以进去，外面有楼梯上屋顶</li><li>地上捡 🩹 补血、🛡️ 护甲、🔭 高倍镜、💣 手雷、💨 烟雾弹（烟挡住视线）</li><li>组队：没血先倒地 🆘，20 秒内队友按住「救」4 秒就起来；全队倒地就输</li><li>📦 半分钟左右有空投掉下来，抢到就满血满装备；海上那只 🦆 大鸭子也可以打打看</li><li>倒了也有得玩：丢 🐔 尖叫鸡给打倒你的人，大家都会看到他躲在哪</li><li>有人开镜瞄你会提醒 👁️；一局打倒 3 个的人变 👑 头号目标，地图看得到他；上一局先倒的，下一局送 🛡️</li></ul>';
  function zjStop() { if (!zj) return; gfxMkOff(zj); zjGyroOff(); cancelAnimationFrame(zj.raf); window.removeEventListener('keydown', zj.kd); window.removeEventListener('keyup', zj.ku); window.removeEventListener('pointerup', zj.pu); window.removeEventListener('pointercancel', zj.pu); if (zj.r3) { zjManOff(zj.r3); try { zj.r3.renderer.dispose(); zj.r3.renderer.domElement.remove(); } catch {} } zj = null; }
  function zjSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (zj && zj.key === key) return zj; zjStop();
    zj = { key, seed: g.seed, round: 0, canvas: document.createElement('canvas'), me: null, pos: {}, bots: {}, hp: {}, ar: {}, dead: {}, taken: {}, htaken: {}, items: [], tr: [], fx: [], feed: [], keys: {}, joy: null, nades: [], smokes: [], boom: [], kn: {}, knR: {}, bled: {}, nk: 'frag', last: performance.now(), sent: 0, hud: 0, zt: 0, ht: 0, ended: 0, tOff: 0, botsOff: 0, cam: null, map: null, mk: '', bh: {}, msgH: null, st: {}, dkG: {}, ckT: {}, ckN: 0, ckB: 0, hd: {}, note: null, foe: null, sp: null, spc: null };
    zj.duel = g.kind === 'duel'; zj.R = zj.duel ? 62 : ZJ.ISL; zj.E = zj.R - 3; // 对狙的岛小一点
    zj.canvas.className = 'sn2d'; zj.map = zj.duel ? zjDuelMap(g.mseed || g.seed) : zjMap(g.mseed || g.seed);
    zjNewRound(g);
    const MOVE = { w: 1, a: 1, s: 1, d: 1 };
    zj.kd = e => { const k = (e.key || '').toLowerCase(); if (MOVE[k] || k.startsWith('arrow')) { zj.keys[k] = 1; if (k.startsWith('arrow')) e.preventDefault(); } if (e.repeat) return; if (k === ' ') { e.preventDefault(); zjFire(); } if (k === 'r') zjReload(); if (k === 'c') zjCrouch(); if (k === 'j') zj.jq = 1; if (k === 'g') zjThrow(); if (k === 'v') zjSetSave({ tp: !zjSet.tp }); if (k === 'f') { if (zjSet.hold) zjScope(true, 'key'); else zjScope(!zj.me.scoped, 'tap'); } };
    zj.ku = e => { const k = (e.key || '').toLowerCase(); delete zj.keys[k]; if (k === 'f' && zj.scopePid === 'key') zjScopeUp(); };
    // 重画时按钮会被换掉：手指放开一律在 window 收（摇杆、转头、开镜）
    zj.pu = e => { if (!zj) return; if (zj.scopePid === e.pointerId) zjScopeUp(); if (zj.rv && zj.rv.pid === e.pointerId) zj.rv = null; if (zj.lookPid === e.pointerId) zj.lookPid = null; if (zj.joyPid === e.pointerId) { zj.joy = null; zj.joyPid = null; const j = $('#zjJoy'), kn = $('#zjKnob'); if (j) j.classList.remove('on'); if (kn) kn.style.transform = ''; } };
    window.addEventListener('keydown', zj.kd); window.addEventListener('keyup', zj.ku); window.addEventListener('pointerup', zj.pu); window.addEventListener('pointercancel', zj.pu);
    if (zjSet.gyro) zjGyroOn();
    const loop = () => { if (!zj || zj.key !== key) return; zjFrame(); zj.raf = requestAnimationFrame(loop); }; zj.raf = requestAnimationFrame(loop);
    if (!window.__zjNo3d) cmLoad3().then(ok => { if (zj && zj.key === key) { if (ok) zj3Init(); else zj.no3d = 1; } }); else zj.no3d = 1; // 3D 慢慢载，载好之前先画 2D
    return zj;
  }
  const zjBotNew = b => ({ ...b, inv: { frag: Math.random() < 0.35 ? 1 : 0, smoke: Math.random() < 0.3 ? 1 : 0 }, think: Math.random() * 0.4, tgt: null, react: 0, wp: null, stuck: 0, sent: 0, lastD: 1e9, mvT: 2 + Math.random() * 5 }); // mvT：先走几秒找位置
  function zjHostSwap(G) { // 房主换人：新房主接手电脑（从大家看到的位置接着走），旧房主改成听新房主的
    if (role === 'host') {
      for (const id of G.ids) if (isBot(id) && !zj.bots[id]) { const p = zj.pos[id]; if (!p) continue; delete zj.pos[id]; zj.bots[id] = { ...zjBotNew(p), tx: null, vy: 0 }; }
      Object.assign(zj.htaken, zj.taken); for (const id in zj.dead) if (G.ph === 'play' && !(G.dead || {})[id]) zjDie(G, id, null, 0); // 旧房主来不及记的
    } else for (const id in zj.bots) { zj.pos[id] = { ...zj.bots[id], tx: null }; delete zj.bots[id]; }
  }
  function zjNewRound(G) { // 每局：回出生点、满血、弹夹满、道具重新放
    const sp = zjSpawns(G); zj.round = G.round; zj.dead = {}; zj.taken = {}; zj.htaken = {}; zj.tr = []; zj.fx = []; zj.feed = []; zj.zt = 0; zj.ht = 0; zj.ended = 0; zj.scopePid = null; zj.cam = null; zj.claim = {}; zj.nades = []; zj.smokes = []; zj.boom = []; zj.kn = {}; zj.knR = {}; zj.bled = {}; zj.rv = null; zj.jq = 0; zj.ckT = {}; zj.sp = null; zj.spc = null; zj.dT = 0; zj.bossW = null; zj.boxW = 0; zj.ckB = 0; if (zj.note && zj.note.lv < 2) zj.note = null;
    zj.items = zjItemsFor(G); zj.me = zjBody(sp[me.id] || { x: 0, z: 0, yaw: 0 }); zj.bots = {}; zj.pos = {};
    G.ids.forEach(id => {
      zj.hp[id] = ZJ.HP; zj.ar[id] = 0; if (id === me.id) return;
      if (isBot(id) && role === 'host') zj.bots[id] = zjBotNew(zjBody(sp[id]));
      else zj.pos[id] = { ...zjBody(sp[id]), tx: null };
    });
    if (G.round > 1) for (const id of G.hlp || []) if (G.ids.includes(id)) zj.ar[id] = ZJ.AR;
    const o = rel.get('snipe:' + zj.key + ':' + G.round); if (o) { const { me: q, ...r } = o; Object.assign(zj, r, { htaken: { ...r.taken } }); Object.assign(zj.me, q); } // 重开网页：血、甲、捡走的、站哪里接着
    const f = $('#zjFeed'); if (f) f.innerHTML = '';
  }
  function zjLive() { const G = zjG(); if (!G || !zj || G.ph !== 'play' || zj.round !== G.round || !zjAlive(G, me.id)) return false; const el = zjEl(G); return el >= 0 && el < ZJ.R_TIME; }
  // ── 我的动作（自己手机马上算）──
  function zjAim() { // 现在真的瞄在哪（开镜会晃；按越久、蹲着越稳）
    const m = zj.me; if (!m.scoped || !ZJ.SWAY) return [m.yaw, m.pitch];
    const t = performance.now() / 1000, A = ZJ.SWAY * (m.mv > 0.1 ? 2.2 : 1) * (m.c ? 0.55 : 1) * (0.45 + 0.55 * Math.max(0, 1 - m.hold / 1.6));
    return [m.yaw + A * (Math.sin(t * 1.1) + 0.5 * Math.sin(t * 2.3 + 1)), m.pitch + A * 0.8 * (Math.sin(t * 1.7 + 2) + 0.4 * Math.sin(t * 3.1))];
  }
  function zjFire() {
    const G = zjG(); if (!zjLive() || zjKn(G, me.id)) return false; const m = zj.me;
    if (m.rl > 0 || m.bolt > 0) { if (m.rl <= 0 && m.bolt > 0.25) sfx.tap(); return false; }
    if (m.mag <= 0) { zjReload(); return false; }
    m.mag--; m.bolt = ZJ.BOLT; m.rev = ZJ.REV; m.kick = 1;
    const o = [m.x, zjEye(m), m.z]; let d;
    if (zj.r3) { const [yw, pt] = zjAim(), sp = m.scoped ? 0 : ZJ.HIP; d = zjDir(yw + (Math.random() - 0.5) * sp, pt + (Math.random() - 0.5) * sp);
      if (zjSet.tp && !m.scoped && zj.camP) { const c = zj.camP, r0 = zjRay(G, me.id, c, d), e0 = [c[0] + d[0] * r0.t, c[1] + d[1] * r0.t, c[2] + d[2] * r0.t], dx = e0[0] - o[0], dy = e0[1] - o[1], dz = e0[2] - o[2], L = Math.hypot(dx, dy, dz); if (L > 1) d = [dx / L, dy / L, dz / L]; } } // 第三人称：准星对到的地方，从枪口打过去
    else d = zj2Dir(G, o);
    const r = zjRay(G, me.id, o, d), dk = r.hit ? 0 : zjDuckHit(G, o, d, r.t); if (dk) r.t = dk; const e = [o[0] + d[0] * r.t, o[1] + d[1] * r.t, o[2] + d[2] * r.t];
    zjTracer(me.id, o, e, 1); sfx.shoot(); sfx.drum(); fx.vib(25); setTimeout(() => { if (zj) sfx.flip(); }, 450);
    if (r.hit) zjMark(r.hd ? 'hd' : 'b');
    const msg = { t: 'zjf', id: me.id, o: o.map(v => zjNum(v, 2)), e: e.map(v => zjNum(v, 2)), ...(r.hit ? { h: r.hit, hd: r.hd } : {}), ds: Math.round(r.t) };
    if (role === 'host') zjHostShot(G, msg, true); else zjNow(msg);
    if (dk) { zjMark('b'); zjPop(e[0], e[1] + 2, e[2], '嘎！', '#ffe08a', 1); if (role === 'host') zjHostDuck(G, me.id); else zjNow({ t: 'zjk', id: me.id }); }
    if (m.mag <= 0) setTimeout(() => { if (zj && zj.me === m && m.mag <= 0) zjReload(); }, ZJ.BOLT * 1000);
    return r;
  }
  function zjReload() { const m = zj && zj.me; if (!m || !zjLive() || m.rl > 0 || m.mag >= ZJ.MAG) return false; m.rl = ZJ.RELOAD; sfx.card(); return true; }
  function zjCrouch(v) { const m = zj && zj.me; if (!m) return; m.c = v == null ? (m.c ? 0 : 1) : v ? 1 : 0; sfx.tap(); }
  function zjScope(on, pid) { const m = zj && zj.me; if (!m) return false; if (on) { if (zjG() && zjKn(zjG(), me.id)) return false; if (!zjLive() && !(zjG() && zjEl(zjG()) < 0)) return false; m.scoped = true; m.hold = 0; zj.scopePid = pid == null ? 'test' : pid; sfx.tap(); return true; } m.scoped = false; zj.scopePid = null; return true; }
  function zjScopeUp() { // 放开 🔭：按够 0.2 秒就开枪（开枪时还是开镜的准度），然后收镜
    const m = zj && zj.me; if (!m) return false; const held = m.scoped && m.hold >= ZJ.HOLD; let r = false;
    if (held && m.bolt <= 0 && m.rl <= 0) r = zjFire();
    m.scoped = false; zj.scopePid = null; return r;
  }
  function zjAimAt(id, head) { // 测试用：把准星对准某个人的头 / 胸口
    const m = zj.me, p = zjOf(id); if (!p) return false; const ty = (p.y || 0) + (p.kn ? (head ? 0.32 : 0.25) : head ? (p.c ? 1.1 : 1.62) : (p.c ? 0.6 : 1.05)), dx = p.x - m.x, dz = p.z - m.z, dy = ty - zjEye(m);
    m.yaw = Math.atan2(-dx, -dz); m.pitch = Math.atan2(dy, Math.hypot(dx, dz)); return true;
  }
  function zj2Dir(G, o) { // 2D 俯视：没有上下，自动对准你面前（2 度以内）最近的人的胸口；差一点点 = 爆头
    const m = zj.me, f = zjDir(m.yaw, 0), lim = m.scoped ? 0.03 : 0.045; let best = null;
    for (const id of G.ids) { if (!zjFoe(G, me.id, id) || !zjAlive(G, id) || !zjSeen(G, me.id, id)) continue; const p = zjOf(id), dx = p.x - o[0], dz = p.z - o[2], L = Math.hypot(dx, dz); if (L < 0.5) continue; const da = Math.abs(Math.atan2(f[0] * dz - f[2] * dx, f[0] * dx + f[2] * dz)); if (da < lim && (!best || da < best.da)) best = { p, da, L }; }
    if (!best) return zjDir(m.yaw + (m.scoped ? 0 : (Math.random() - 0.5) * ZJ.HIP), -0.01);
    const p = best.p, head = best.da * best.L < 0.12, ty = (p.y || 0) + (p.kn ? 0.28 : head ? (p.c ? 1.1 : 1.62) : (p.c ? 0.6 : 1.05)), dx = p.x - o[0], dy = ty - o[1], dz = p.z - o[2], L = Math.hypot(dx, dy, dz);
    return [dx / L, dy / L, dz / L];
  }
  function zjMark(k) { const e = $('#zjHm'); if (!e) return; e.classList.remove('on', 'hd'); void e.offsetWidth; e.classList.add('on'); if (k === 'hd') e.classList.add('hd'); k === 'hd' ? sfx.pop() : sfx.chip(); }
  function zjTracer(by, o, e, mine) { zj.tr.push({ by, o, e, t: 0, mine: mine ? 1 : 0 }); if (zj.tr.length > 12) zj.tr.shift(); if (!mine) zjNear(by, o, e); }
  function zjNear(by, o, e) { // 子弹从我旁边飞过：咻！
    const G = zjG(), m = zj.me; if (!G || !zjFoe(G, by, me.id) || !zjUp(G, me.id)) return; const h = zjEye(m) - 0.2, d = [e[0] - o[0], e[1] - o[1], e[2] - o[2]], L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, k = ((m.x - o[0]) * d[0] + (h - o[1]) * d[1] + (m.z - o[2]) * d[2]) / L2; if (k < 0.1 || k > 0.99) return;
    const q = Math.hypot(o[0] + d[0] * k - m.x, o[1] + d[1] * k - h, o[2] + d[2] * k - m.z); if (q > 2.2 || q < 0.35) return; const f = zjDir(m.yaw, 0), s = Math.sign((o[0] + d[0] * k - m.x) * Math.cos(m.yaw) - (o[2] + d[2] * k - m.z) * Math.sin(m.yaw)) || 1; zjPop(m.x + f[0] * 3 + Math.cos(m.yaw) * s * 0.7, h + 0.5, m.z + f[2] * 3 - Math.sin(m.yaw) * s * 0.7, '咻！', '#ffffff', 1); sfx.whoosh(); zj.shake = Math.max(zj.shake || 0, 0.12); m.scT = performance.now() + 900;
  }
  function zjPop(x, y, z, txt, c, big) { zj.fx.push({ x, y, z, txt, c: c || '#fff', big: big ? 1 : 0, t: 0 }); }
  // ── 房主：判打中、扣血、倒下、圈、道具 ──
  function zjHostShot(G, m, own) { // 房主收到一枪（自己的 / 电脑的 / 别人送来的）：检查一下再扣血
    if (!own) { const p = zjOf(m.id); if (p) p.rev = ZJ.REV; }
    if (!m.h) zjS(m.id, 'miss'); if (own) zjNow(m); // 自己 / 电脑开的枪：给别人画弹道
    if (!m.h || !G.ids.includes(m.h) || !zjAlive(G, m.id) || !zjAlive(G, m.h) || !zjFoe(G, m.id, m.h) || !(m.ds <= ZJ.RANGE + 5)) return;
    const t = zjOf(m.h); if (!t || !m.e || Math.hypot(m.e[0] - t.x, m.e[2] - t.z) > 3) return; // 太离谱（网络慢看到的位置差太多）就不算
    zjDamage(G, m.id, m.h, m.hd ? 1 : 0, m.ds || 0);
  }
  const zjCanKnock = (G, id) => !!G.team && G.team[id] != null && G.ids.some(o => o !== id && G.team[o] === G.team[id] && zjUp(G, o)); // 组队、还有队友站着 → 倒地，不是直接淘汰
  function zjDamage(G, by, to, hd, ds, dm0, kind) {
    const gx = kind === 'g' ? { g: 1 } : {};
    if (zjKn(G, to)) { zj.hp[to] = 0; const m = { t: 'zjd', to, by, hd: hd ? 1 : 0, ds: Math.round(ds), hp: 0, ar: zj.ar[to] || 0, dm: 0, k: 1, fin: 1, ...gx }; zjOnDmg(m); zjNow(m); zjDie(G, to, by, ds); return; } // 倒地再中 = 淘汰
    let hp = zj.hp[to] != null ? zj.hp[to] : ZJ.HP, ar = zj.ar[to] || 0, dmg = dm0 || ZJ.BODY; zjS(to, 'hit'); if (hd) zjS(by, 'hd');
    if (hd) dmg = 999; else if (ar > 0) { const a = Math.min(ar, Math.round(dmg * ZJ.AR_K)); ar -= a; dmg -= a; }
    hp = Math.max(0, hp - dmg); zj.hp[to] = hp; zj.ar[to] = ar; if (by && !kind) zj.bh[by] = Math.max(zj.bh[by] || 0, ds);
    const kn = hp <= 0 && zjCanKnock(G, to), m = { t: 'zjd', to, by, hd: hd ? 1 : 0, ds: Math.round(ds), hp, ar, dm: Math.round(dmg), k: hp <= 0 && !kn ? 1 : 0, ...(kn ? { kn: 1 } : {}), ...gx };
    if (kind === 'g' && by) { if (by === to) zjS(by, 'self'); else if (hp <= 0) zjS(by, 'nd'); }
    zjOnDmg(m); zjNow(m);
    if (m.k) zjDie(G, to, by, ds); else if (kn) zjKnock(G, to, by);
  }
  function zjOnDmg(m) { // 大家：有人被打中 / 倒地 / 淘汰
    const G = zjG(); if (!G || !zj) return; zj.hp[m.to] = m.hp; if (m.ar != null) zj.ar[m.to] = m.ar;
    const p = zjOf(m.to), out = m.k || m.kn;
    if (m.to === me.id) { zj.hurt = 0.3; sfx.hit(); fx.vib(out ? 300 : [60, 30, 60]); if (out) { if (m.k) sfx.die(); zj.me.scoped = false; zj.scopePid = null; zj.rv = null; } }
    if (m.by === me.id && p && m.to !== me.id) { zjPop(p.x, (p.y || 0) + (p.c ? 1.4 : 2), p.z, m.k ? (m.fin ? '✖ 淘汰' : m.hd ? '💥 爆头击倒' : '击倒') : m.kn ? '🆘 打到倒地' : m.hd ? '爆头' : '-' + (m.dm || ZJ.BODY), out ? '#ffe08a' : m.hd ? '#ff7b6b' : '#fff', out); if (out) { sfx.win(); fx.vib([40, 30, 80]); } }
    const now = performance.now(), b = m.by && zjOf(m.by); if (p) p.hT = now + (out ? 0 : 700); if (b && out && m.by !== m.to) b.smT = now + 2200;
    if (m.to === me.id && m.by && m.by !== me.id) { zj.foe = m.by; zj.hitD = b ? { a: Math.atan2(-(b.x - zj.me.x), -(b.z - zj.me.z)), t: now + 1100 } : null; zjSay(out ? `😡 记住：是 ${zjNm(m.by)} 打倒你！` : `😡 ${zjNm(m.by)} 从${b ? zjSideOf(b) : '远远'}打你！`, out ? 2200 : 1500, out ? 2 : 1); }
    else if (m.by === me.id && out && m.to !== me.id) { const back = zj.foe === m.to; if (back) { zj.foe = null; sfx.big(); } zjSay(back ? `😎 报仇成功！打倒 ${zjNm(m.to)}` : `💥 你打倒了 ${zjNm(m.to)}${m.ds >= 50 ? ` · ${m.ds} 米！` : '！'}`, 1700, back ? 2 : 1); }
    if (m.kn) { zj.kn[m.to] = 1; if (p) { p.kn = 1; p.scoped = false; } zjFeed(m); }
    if (m.k) { zj.dead[m.to] = 1; if (p) { p.deadT = 0.001; p.scoped = false; } zjFeed(m); if (m.to === me.id) zj.dT = now;
      const L = G.ids.filter(id => zjAlive(G, id)); if (!G.team && m.to !== me.id && m.by !== me.id && L.length === G.ids.length - 1 && L.length > 2) zjSay(`🐣 ${zjNm(m.to)} 第一个倒！`, 1500, 0);
      else if (!G.team && L.length === 2 && G.ids.length > 2) { zjSay(L.includes(me.id) ? `⚔️ 最后 2 个：你 vs ${zjNm(L.find(id => id !== me.id))}` : `⚔️ 最后 2 个：${zjNm(L[0])} vs ${zjNm(L[1])}`, 2200, 2); sfx.go(); } }
  }
  function zjFeed(m) {
    const by = m.by, to = m.to, ic = m.g ? '💣' : '🎯', tail = m.kn ? '倒地' : m.fin ? '补枪淘汰' : m.bl ? '流血淘汰' : m.g ? '手雷' : `${m.hd ? '爆头 · ' : ''}${m.ds} 米`, s = by ? `<b>${esc(zjName(by))}</b> ${ic} ${esc(zjName(to))} <small>${tail}</small>` : m.bl ? `${esc(zjName(to))} 流血淘汰` : `${esc(zjName(to))} 倒在雾里`;
    zj.feed.unshift({ h: s, t: performance.now(), me: by === me.id || to === me.id }); zj.feed = zj.feed.slice(0, ZJ.KILLFEED); zj.feedDirty = 1;
  }
  function zjWipe(g) { // 一队全部倒地 → 倒地的也算淘汰
    if (!g.team || !g.kn) return;
    for (const t of [0, 1]) { const ids = g.ids.filter(id => g.team[id] === t && !g.dead[id]); if (!ids.length || ids.some(id => !g.kn[id])) continue;
      for (const id of ids) { const n = g.ids.filter(x => !g.dead[x]).length, by = g.kn[id].by; g.dead = { ...g.dead, [id]: { by, n } }; g.pl[id] = (g.pl[id] || 0) + n; if (by && by !== id && g.ids.includes(by)) g.ko[by] = (g.ko[by] || 0) + 1; }
      const k2 = { ...g.kn }; ids.forEach(id => delete k2[id]); g.kn = k2; }
  }
  function zjKnock(G, id, by) { // 房主：倒地记进状态（20 秒没人救就淘汰）
    const rd = G.round, at = zjNum(zjEl(G), 1);
    zjSave(st => { const g = st.g; if (!g || st.game !== 'snipe' || g.ph !== 'play' || g.round !== rd || !g.ids.includes(id) || g.dead[id] || (g.kn || {})[id]) return false; g.kn = { ...(g.kn || {}), [id]: { by: by || null, at } }; zjWipe(g); zjRoundEnd(st); });
  }
  function zjRevive(G, by, to) { // 房主：队友按住「救」4 秒 → 起来，30 血
    const a = zjOf(by), b = zjOf(to); if (!a || !b || !zjUp(G, by) || !zjKn(G, to) || zjFoe(G, by, to) || Math.hypot(a.x - b.x, a.z - b.z) > ZJ.REV_R + 1) return false;
    const rd = G.round; zj.hp[to] = ZJ.KN_HP; zj.bled[to] = 0; const m = { t: 'zjrvd', to, by, hp: ZJ.KN_HP }; zjOnRev(m); zjNow(m);
    zjSave(st => { const g = st.g; if (!g || g.ph !== 'play' || g.round !== rd || !(g.kn || {})[to]) return false; const k2 = { ...g.kn }; delete k2[to]; g.kn = k2; }); return true;
  }
  function zjOnRev(m) { if (!zj) return; const G = zjG(); zj.knR[m.to] = G && G.kn && G.kn[m.to] ? G.kn[m.to].at : -1; zj.kn[m.to] = 0; zj.hp[m.to] = m.hp; const p = zjOf(m.to); if (p) { p.kn = 0; zjPop(p.x, (p.y || 0) + 2, p.z, '💚 救起来了', '#8fe3a8', 1); } if (m.to === me.id) { sfx.ok(); fx.vib([30, 30, 30]); fx.toast('队友把你救起来了'); } if (m.by === me.id) sfx.win(); }
  function zjNearKn(G) { const m = zj.me; let best = null; for (const id of G.ids) { if (id === me.id || zjFoe(G, me.id, id) || !zjKn(G, id)) continue; const p = zjOf(id); if (!p) continue; const d = Math.hypot(p.x - m.x, p.z - m.z); if (d < ZJ.REV_R && (!best || d < best.d)) best = { id, d }; } return best && best.id; }
  // ── 💣 手雷 / 💨 烟雾弹：每台手机都照一样的方法算飞到哪里；房主说什么时候爆 ──
  function zjNadeStep(n, h) {
    const M = zj.map, p = n.p, v = n.v, px = p[0], py = p[1], pz = p[2];
    v[1] -= 9.8 * h; p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h;
    if (p[1] < 0.08) { p[1] = 0.08; if (v[1] < 0) v[1] = -v[1] * 0.32; v[0] *= 0.72; v[2] *= 0.72; if (Math.abs(v[1]) < 0.8) v[1] = 0; }
    for (const o of M.box) { if (p[0] <= o.x0 || p[0] >= o.x1 || p[2] <= o.z0 || p[2] >= o.z1 || p[1] <= o.y0 || p[1] >= o.h) continue;
      if (py >= o.h) { p[1] = o.h + 0.01; v[1] = Math.abs(v[1]) * 0.32; v[0] *= 0.72; v[2] *= 0.72; if (v[1] < 0.8) v[1] = 0; }
      else if (py <= o.y0) { p[1] = o.y0 - 0.01; v[1] = -Math.abs(v[1]) * 0.3; }
      else if (px <= o.x0 || px >= o.x1) { p[0] = px; v[0] = -v[0] * 0.4; } else { p[2] = pz; v[2] = -v[2] * 0.4; } }
    for (const o of M.rocks) { const cy = o.r * 0.45, dx = p[0] - o.x, dy = p[1] - cy, dz = p[2] - o.z, d = Math.hypot(dx, dy, dz); if (d >= o.r || d < 1e-4) continue; const nx = dx / d, ny = dy / d, nz = dz / d, vn = v[0] * nx + v[1] * ny + v[2] * nz; p[0] = o.x + nx * (o.r + 0.01); p[1] = cy + ny * (o.r + 0.01); p[2] = o.z + nz * (o.r + 0.01); if (vn < 0) { v[0] -= 1.4 * vn * nx; v[1] -= 1.4 * vn * ny; v[2] -= 1.4 * vn * nz; v[0] *= 0.75; v[1] *= 0.75; v[2] *= 0.75; } }
    const dd = Math.hypot(p[0], p[2]); if (dd > zj.E) { p[0] *= zj.E / dd; p[2] *= zj.E / dd; v[0] *= -0.3; v[2] *= -0.3; }
  }
  function zjThrowFrom(b, id, k, yaw, pitch) { // 丢出去（自己 / 电脑）
    const d = zjDir(yaw, pitch), o = [b.x + d[0] * 0.4, zjEye(b) + 0.1, b.z + d[2] * 0.4].map(x => zjNum(x, 2)), v = d.map(x => zjNum(x * ZJ.THROW, 2)), nid = id + ':' + Math.random().toString(36).slice(2, 7);
    zj.nades.push({ id, k, nid, p: o.slice(), v: v.slice(), t: 0, acc: 0, fuse: k === 'frag' ? ZJ.FUSE : ZJ.SFUSE }); if (b.inv) b.inv[k] = Math.max(0, (b.inv[k] || 0) - 1); zj.thrown = (zj.thrown || 0) + 1; if (isBot(id)) zj.botThrown = (zj.botThrown || 0) + 1;
    zjNow({ t: 'zjg', id, k, n: nid, p: o, v }); if (Math.hypot(b.x - zj.me.x, b.z - zj.me.z) < 60) sfx.flip();
  }
  function zjThrow(k) { // 我按 💣 / 💨
    const G = zjG(); if (!zjLive() || zjKn(G, me.id)) return false; const m = zj.me, other = x => (x === 'frag' ? 'smoke' : 'frag'); k = k || zj.nk || 'frag'; if (!m.inv[k]) k = other(k); if (!m.inv[k]) return false;
    zjThrowFrom(m, me.id, k, m.yaw, zj.r3 ? clamp(m.pitch + 0.15, -0.6, 1.2) : 0.42); if (m.scoped) zjScope(false); if (!m.inv[k]) zj.nk = other(k); return true;
  }
  function zjBotThrow(b, id, t, k) { const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz) * (0.92 + Math.random() * 0.16), yaw = Math.atan2(-dx, -dz), pt = k === 'smoke' && d < 4 ? -0.4 : 0.5 * Math.asin(clamp(9.8 * d / (ZJ.THROW * ZJ.THROW), 0, 1)) - 0.05; b.yaw = yaw; zjThrowFrom(b, id, k, yaw, pt); }
  function zjBoomFx(m) { // 爆了：💣 火光 / 💨 一团烟
    if (!zj) return; zj.nades = zj.nades.filter(n => n.nid !== m.n); const d = Math.hypot(m.p[0] - zj.me.x, m.p[2] - zj.me.z);
    if (m.k === 'smoke') { zj.smokes.push({ x: m.p[0], y: m.p[1] + 1.2, z: m.p[2], t: 0, r: 0 }); if (d < 60) sfx.chip(); return; }
    zj.boom.push({ x: m.p[0], y: m.p[1] + 0.4, z: m.p[2], t: 0 }); if (d < 140) { sfx.drum(); sfx.shoot(); } if (d < 18) { fx.vib(90); zj.shake = 0.5 * (1 - d / 18); }
  }
  function zjFragHit(G, by, p) { // 房主：手雷伤害（越近越痛，墙挡得住，不伤队友）
    const o = [p[0], p[1] + 0.3, p[2]], th = zjOf(by), dsT = th ? Math.round(Math.hypot(th.x - p[0], th.z - p[2])) : 0;
    for (const id of G.ids) { if (!zjAlive(G, id) || (id !== by && !zjFoe(G, by, id))) continue; const q = zjOf(id); if (!q) continue;
      const dx = q.x - o[0], dy = zjChest(q) - o[1], dz = q.z - o[2], L = Math.hypot(dx, dy, dz); if (L > ZJ.FRAG_R) continue;
      if (L > 0.3 && zjRayCover(o, [dx / L, dy / L, dz / L], L) < L - 0.35) continue;
      const dm = Math.round(ZJ.FRAG * Math.pow(1 - L / ZJ.FRAG_R, 0.7)); if (dm >= 4) zjDamage(G, by, id, 0, dsT, dm, 'g'); }
  }
  function zjNades(G, dt) {
    const H = 1 / 120;
    for (const n of zj.nades) { n.acc += dt; n.t += dt; while (n.acc >= H) { n.acc -= H; zjNadeStep(n, H); } }
    const done = zj.nades.filter(n => n.t >= n.fuse); zj.nades = zj.nades.filter(n => n.t < n.fuse);
    if (role === 'host') for (const n of done) { const m = { t: 'zjx', id: n.id, k: n.k, n: n.nid, p: n.p.map(v => zjNum(v, 2)) }; zjBoomFx(m); zjNow(m); if (n.k === 'frag') zjFragHit(G, n.id, m.p); }
    for (const c of zj.smokes) { c.t += dt; c.r = ZJ.SMOKE_R * Math.min(1, c.t / 1.2) * (c.t > ZJ.SMOKE_T - 2 ? Math.max(0, (ZJ.SMOKE_T - c.t) / 2) : 1); } zj.smokes = zj.smokes.filter(c => c.t < ZJ.SMOKE_T);
    for (const b of zj.boom) b.t += dt; zj.boom = zj.boom.filter(b => b.t < 0.7); zj.shake = Math.max(0, (zj.shake || 0) - dt);
  }
  function zjDie(G, id, by, ds) { // 房主：倒下记进状态（这局第几名、谁打的），剩一个人（或一队）就结束这局
    const rd = G.round; if (!Object.keys(G.dead || {}).length) zjS(id, 'fst');
    zjSave(st => { const g = st.g; if (!g || st.game !== 'snipe' || g.ph !== 'play' || g.round !== rd || !g.ids.includes(id) || g.dead[id]) return false;
      const n = g.ids.filter(x => !g.dead[x]).length; g.dead = { ...g.dead, [id]: { by: by || null, n } }; g.pl[id] = (g.pl[id] || 0) + n;
      if (by && by !== id && g.ids.includes(by)) g.ko[by] = (g.ko[by] || 0) + 1;
      if (g.kn && g.kn[id]) { const k2 = { ...g.kn }; delete k2[id]; g.kn = k2; } zjWipe(g);
      for (const [k, v] of Object.entries(zj.bh)) g.bh[k] = Math.max(g.bh[k] || 0, Math.round(v));
      zjRoundEnd(st); });
  }
  function zjRoundEnd(st, force, hp) { // 这局完了没？完了 → 赢的人 / 队 +1；够了就结束整场，不然下一局
    const g = st.g; if (g.ph !== 'play') return false; const live = g.ids.filter(id => !g.dead[id]), keys = [...new Set(live.map(id => zjKey(g, id)))];
    if (!force && keys.length > 1) return;
    let wk = keys.length === 1 ? keys[0] : null;
    if (force && keys.length > 1) { const tot = {}; live.forEach(id => (tot[zjKey(g, id)] = (tot[zjKey(g, id)] || 0) + Math.max(0, (hp || {})[id] != null ? hp[id] : ZJ.HP))); const srt = keys.slice().sort((a, b) => tot[b] - tot[a]); wk = tot[srt[0]] > tot[srt[1]] ? srt[0] : null; } // 时间到：比剩下的血
    live.forEach(id => (g.pl[id] = (g.pl[id] || 0) + (wk != null && zjKey(g, id) === wk ? 1 : 2)));
    g.wins = g.wins || {}; if (wk != null) g.wins[wk] = (g.wins[wk] || 0) + 1; g.rw = wk; g.rws = (g.rws || []).concat([wk]);
    if ((wk != null && g.wins[wk] >= zjWin(g)) || g.round >= g.best) return zjOver(st);
    g.hlp = zjHelp(g); g.round++; g.dead = {}; g.kn = {};
  }
  function zjOver(st) {
    const g = st.g; g.ph = 'over'; g.fun = zjFunL(g); const W = k => (g.wins || {})[k] || 0;
    const srt = a => a.slice().sort((x, y) => W(zjKey(g, y)) - W(zjKey(g, x)) || (g.pl[x] || 0) - (g.pl[y] || 0) || (g.ko[y] || 0) - (g.ko[x] || 0)); // 赢的局数 → 名次加起来（小的好）→ 打倒几个
    if (g.team) {
      const side = [0, 1].map(t => g.ids.filter(id => g.team[id] === t)), w0 = W('0'), w1 = W('1'), wt = w0 !== w1 ? (w0 > w1 ? 0 : 1) : -1;
      g.winT = wt; g.rank = wt < 0 ? srt(g.ids) : [...srt(side[wt]), ...srt(side[1 - wt])]; g.win = wt < 0 ? null : g.rank[0];
      if (wt >= 0) awardTeam(st, side[wt]); else stampRes(st, {}); return;
    }
    const rk = srt(g.ids); g.rank = rk; g.win = rk[0] || null; award(st, rk); // 最后站着的（赢最多局的）排第一
  }
  function zjHostPick(G, id, i) { // 房主：谁捡到道具
    const it = zj.items[i]; if (!it || zj.htaken[i] || !zjUp(G, id) || !zjItOn(it, zjEl(G) + 0.3)) return; const ow = zjOf(id); if ((it.ty === 'frag' || it.ty === 'smoke') && ow && ow.inv && ow.inv[it.ty] >= ZJ.NADE_MAX) return; // 最多带 3 个
    zj.htaken[i] = 1; let hp = zj.hp[id] != null ? zj.hp[id] : ZJ.HP, ar = zj.ar[id] || 0, sc = 0;
    zjS(id, it.ty === 'box' ? 'box' : 'it'); if (it.ty === 'box') { hp = ZJ.HP; ar = ZJ.AR; sc = 1; } else if (it.ty === 'heal') hp = Math.min(ZJ.HP, hp + ZJ.HEAL); else if (it.ty === 'armor') ar = ZJ.AR; else sc = 1;
    zj.hp[id] = hp; zj.ar[id] = ar; const m = { t: 'zjpi', i, id, ty: it.ty, hp, ar, sc };
    zjOnPick(m); zjNow(m);
  }
  function zjOnPick(m) { if (!zj) return; zj.taken[m.i] = 1; zj.hp[m.id] = m.hp; zj.ar[m.id] = m.ar; const p = zjOf(m.id); if (m.sc && p) p.sc = 1; if ((m.ty === 'frag' || m.ty === 'smoke') && p && p.inv) { p.inv[m.ty] = Math.min(ZJ.NADE_MAX, (p.inv[m.ty] || 0) + 1); if (m.id === me.id && !p.inv[zj.nk]) zj.nk = m.ty; } if (m.ty === 'box') { if (p && p.inv) p.inv.frag = Math.min(ZJ.NADE_MAX, (p.inv.frag || 0) + 1); if (p) p.smT = performance.now() + 2200; zjSay(m.id === me.id ? '📦 你抢到空投！满血满装备' : `📦 ${zjNm(m.id)} 抢到空投！满血满装备`, 1900, 1); } if (m.id === me.id) { const I = ZJ_IT[m.ty]; sfx.ok(); fx.vib(20); if (I) zjPop(zj.me.x - Math.sin(zj.me.yaw) * 2, 1.6, zj.me.z - Math.cos(zj.me.yaw) * 2, I.e + ' ' + I.n, '#ffe08a', 1); } }
  function zjZoneTick(G, el) { // 房主：每秒扣圈外的人
    const z = zjZoneAt(G, el), out = {};
    for (const id of G.ids) { if (!zjAlive(G, id)) continue; const p = zjOf(id); if (!p) continue;
      if (zjKn(G, id)) { const k = (G.kn || {})[id]; if (k && el - k.at >= ZJ.KNOCK && !zj.bled[id]) { zj.bled[id] = 1; zj.hp[id] = 0; const m = { t: 'zjd', to: id, by: k.by, hd: 0, ds: 0, hp: 0, ar: 0, k: 1, bl: 1 }; zjOnDmg(m); zjNow(m); zjDie(G, id, k.by, 0); } continue; } // 倒地 20 秒没人救 → 淘汰
      if (zjOutside(z, p)) { zj.hp[id] = Math.max(0, (zj.hp[id] != null ? zj.hp[id] : ZJ.HP) - z.dmg); if (id === me.id) { zj.fogHit = 0.4; sfx.tick(); } if (zj.hp[id] <= 0) { if (zjCanKnock(G, id)) { const m = { t: 'zjd', to: id, by: null, hd: 0, ds: 0, hp: 0, ar: 0, k: 0, kn: 1, z: 1 }; zjOnDmg(m); zjNow(m); zjKnock(G, id, null); } else { const m = { t: 'zjd', to: id, by: null, hd: 0, ds: 0, hp: 0, ar: 0, k: 1, z: 1 }; zjS(id, 'fog'); zjOnDmg(m); zjNow(m); zjDie(G, id, null, 0); } } } }
    G.ids.forEach(id => (out[id] = [Math.round(zj.hp[id] != null ? zj.hp[id] : ZJ.HP), Math.round(zj.ar[id] || 0)]));
    zjSend({ t: 'zjh', hp: out });
  }
  // ── 电脑（房主的手机算）──
  function zjBotFire(G, id, b) {
    const t = zjOf(b.tgt); if (!t) return; const d = Math.hypot(t.x - b.x, t.z - b.z), mv = t.mv > 0.2 || Math.hypot((t.nvx || 0), (t.nvz || 0)) > 0.5;
    const pHit = clamp(0.42 - d / 220, 0.1, 0.36) * (t.c ? 0.75 : 1) * (mv ? 0.7 : 1) * (isBot(b.tgt) ? 1 : 0.8) * (zj.fast ? 2.2 : 1), hit = Math.random() < pHit, head = hit && Math.random() < (isBot(b.tgt) ? 0.15 : 0.08); // 电脑打真人：准一点点就好，很少爆头
    const o = [b.x, zjEye(b), b.z]; let ty = (t.y || 0) + (t.kn ? 0.28 : head ? (t.c ? 1.1 : 1.62) : (t.c ? 0.6 : 1.05)), tx = t.x, tz = t.z;
    if (!hit) { const a = Math.random() * 6.283, k = 0.9 + Math.random() * 1.2; tx += Math.cos(a) * k; tz += Math.sin(a) * k; ty += (Math.random() - 0.3) * 1.2; }
    const dx = tx - o[0], dy = ty - o[1], dz = tz - o[2], L = Math.hypot(dx, dy, dz), dir = [dx / L, dy / L, dz / L], r = zjRay(G, id, o, dir), e = [o[0] + dir[0] * r.t, o[1] + dir[1] * r.t, o[2] + dir[2] * r.t];
    zj.bs = (zj.bs || 0) + 1; b.mag--; b.bolt = (ZJ.BOT_CD + Math.random() * 1.5) * (zj.fast ? 0.45 : 1); b.rev = ZJ.REV; if (b.mag <= 0) { b.rl = ZJ.RELOAD + 0.6; b.mag = ZJ.MAG; }
    zjTracer(id, o, e, 0); if (Math.hypot(b.x - zj.me.x, b.z - zj.me.z) < 150) sfx.shoot();
    zjHostShot(G, { t: 'zjf', id, o: o.map(v => zjNum(v, 2)), e: e.map(v => zjNum(v, 2)), ...(r.hit ? { h: r.hit, hd: r.hd } : {}), ds: Math.round(r.t) }, true);
  }
  function zjBots(G, el, dt, now) {
    const z = zjZoneAt(G, el), nz = z.next || z; zj.fast = el > 5 && G.ids.every(id => isBot(id) || !zjAlive(G, id)); // 真人都倒了：电脑打快一点，不用等
    for (const [id, b] of Object.entries(zj.bots)) {
      if (!zjAlive(G, id)) { if (!zj.botsOff && now > (b.ckN || (b.ckN = now + 7000 + Math.random() * 9000))) { b.ckN = now + 18000 + Math.random() * 16000; const L = G.ids.filter(o => zjFoe(G, id, o) && zjAlive(G, o)), k = ((G.dead || {})[id] || {}).by, to = L.includes(k) && Math.random() < 0.6 ? k : L[Math.floor(Math.random() * L.length)]; if (to && L.length > 1 && now > zj.ckB && zjChk(id, to)) { zj.ckB = now + 20000; zjNow({ t: 'zjc', by: id, to }); } } continue; }
      b.bolt = Math.max(0, b.bolt - dt); b.rl = Math.max(0, b.rl - dt); b.rev = Math.max(0, b.rev - dt); b.think -= dt; b.mv = 0; b.mvT = Math.max(0, (b.mvT || 0) - dt);
      const kn = zjKn(G, id); b.kn = kn ? 1 : 0;
      if (!zj.botsOff && !b.frz) {
        if (kn) { // 倒地：慢慢爬去最近的队友
          b.scoped = false; b.c = 0; let mate = null, md = 1e9; for (const o of G.ids) { if (o === id || zjFoe(G, id, o) || !zjUp(G, o)) continue; const p = zjOf(o); if (!p) continue; const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < md) { md = d; mate = p; } }
          if (mate && md > 1.4 && md < 40) { const dx = mate.x - b.x, dz = mate.z - b.z; b.x += dx / md * ZJ.CRAWL * dt; b.z += dz / md * ZJ.CRAWL * dt; b.yaw = Math.atan2(-dx, -dz); b.walk += dt * 0.4; b.mv = 1; }
          zjCollide(b); zjMoveV(b, dt);
        } else {
          if (b.think <= 0) {
            b.think = 0.3 + Math.random() * 0.3;
            const foes = G.ids.filter(o => zjFoe(G, id, o) && zjAlive(G, o)).map(o => [o, zjOf(o)]).filter(([o, p]) => p && Math.hypot(p.x - b.x, p.z - b.z) < ZJ.BOT_SEE && zjSeen(G, id, o)).sort((x, y) => (zjKn(G, x[0]) - zjKn(G, y[0])) * 1000 + Math.hypot(x[1].x - b.x, x[1].z - b.z) - Math.hypot(y[1].x - b.x, y[1].z - b.z)); // 先打站着的
            const nt = foes[0] ? foes[0][0] : null; if (nt !== b.tgt) { b.tgt = nt; b.react = ZJ.BOT_RT + Math.random() * 1.2; b.c = nt && Math.random() < 0.45 ? 1 : 0; }
            b.rvTo = null; if (!nt) { let best = null; for (const o of G.ids) { if (o === id || zjFoe(G, id, o) || !zjKn(G, o)) continue; const p = zjOf(o); if (!p) continue; const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < 35 && (!best || d < best[1])) best = [o, d]; } if (best) b.rvTo = best[0]; } // 没看到敌人 → 去救倒地的队友
            const wantIn = zjOutside({ x: nz.x, z: nz.z, r: nz.r * 0.75 }, b) && (z.shrink || z.wait < 12 || zjOutside(z, b));
            if (!b.rvTo && (wantIn || !b.wp || Math.hypot(b.wp[0] - b.x, b.wp[1] - b.z) < 2)) { // 去下一圈里面（找个掩体旁边）
              const M = zj.map, cov = [...M.rocks, ...M.walls, ...M.blds, ...M.trees].filter(o => Math.hypot(o.x - nz.x, o.z - nz.z) < nz.r * 0.8 && (!zj.duel || Math.abs(o.z) < 34)); // 对狙：电脑往中间的掩体走
              const bx = zj.items.find(it => it.ty === 'box' && !zj.htaken[it.i] && el >= it.at && !zjOutside(z, it)); if (bx && Math.random() < 0.35) b.wp = [bx.x, bx.z]; // 有的电脑去抢空投
              else if (cov.length && Math.random() < 0.7) { const o = cov[Math.floor(Math.random() * cov.length)], a = Math.random() * 6.283, rr = (o.r || Math.max(o.w || 1, o.d || 1) / 2) + (o.b ? 2.6 : 1.5); b.wp = [o.x + Math.cos(a) * rr, o.z + Math.sin(a) * rr]; }
              else { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * nz.r * 0.7; b.wp = [nz.x + Math.cos(a) * d, nz.z + Math.sin(a) * d]; }
              b.lastD = 1e9;
            }
          }
          const t = b.tgt && zjOf(b.tgt);
          if (t && zjAlive(G, b.tgt) && !zjOutside(z, b) && b.mvT <= 0) { // 看到人：转过去、瞄一下（反应时间）、开枪；开完常常换个位置
            const want = Math.atan2(-(t.x - b.x), -(t.z - b.z)); let da = want - b.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); b.yaw += clamp(da, -3 * dt, 3 * dt);
            const d = Math.hypot(t.x - b.x, t.z - b.z); b.pitch = Math.atan2(zjChest(t) - zjEye(b), Math.max(0.5, d)); b.scoped = d > 12 && Math.abs(da) < 0.3; // 开镜瞄你（别人看得到）
            if (Math.abs(da) < 0.2) b.react -= dt;
            if (b.react <= 0 && b.bolt <= 0 && b.rl <= 0 && el > ZJ.SAFE) { // 刚落地 8 秒电脑不开枪
              if (b.inv.frag > 0 && d > 9 && d < 24 && !zjKn(G, b.tgt) && Math.random() < ZJ.BOT_NADE) { zjBotThrow(b, id, t, 'frag'); b.bolt = 1.4; b.mvT = 1 + Math.random() * 1.5; b.wp = null; b.think = 0; } // 有时候丢手雷
              else { zjBotFire(G, id, b); if (Math.random() < 0.6) { b.mvT = 1.6 + Math.random() * 2.4; b.wp = null; b.think = 0; b.react = 0.6; } }
            }
          } else if (b.rvTo) { // 跑过去，蹲着按 4 秒
            b.scoped = false; const p = zjOf(b.rvTo); if (!p || !zjKn(G, b.rvTo)) { b.rvTo = null; b.rvT = 0; } else { const dx = p.x - b.x, dz = p.z - b.z, L = Math.hypot(dx, dz); if (L > 1.3) { const sp = ZJ.SPD * 0.85; b.x += dx / L * sp * dt; b.z += dz / L * sp * dt; b.yaw = Math.atan2(-dx, -dz); b.walk += dt; b.mv = 1; b.rvT = 0; b.c = 0; } else { b.c = 1; b.rvT = (b.rvT || 0) + dt; if (b.rvT >= ZJ.REVIVE) { zjRevive(G, id, b.rvTo); b.rvTo = null; b.rvT = 0; b.c = 0; } } }
          } else if (b.wp) {
            b.c = 0; b.scoped = false; const dx = b.wp[0] - b.x, dz = b.wp[1] - b.z, L = Math.hypot(dx, dz);
            if (L > 0.5) { const sp = ZJ.SPD * 0.85; b.x += dx / L * sp * dt; b.z += dz / L * sp * dt; b.yaw = Math.atan2(-dx, -dz); b.walk += dt; b.mv = 1; }
            b.stuck += dt; if (L < b.lastD - 0.5) { b.lastD = L; b.stuck = 0; } if (b.stuck > 0.7 && b.stuck < 0.8) zjJump(b); if (b.stuck > 1.4) { b.wp = null; b.stuck = 0; b.think = 0; } // 卡住先跳（翻矮墙）
          }
          const hpN = zj.hp[id] != null ? zj.hp[id] : ZJ.HP; if (b.inv.smoke > 0 && t && hpN < 50 && b.lastHp != null && hpN < b.lastHp) { zjBotThrow(b, id, { x: b.x + (t.x - b.x) * 0.12, z: b.z + (t.z - b.z) * 0.12 }, 'smoke'); b.mvT = 2.5; b.wp = null; } b.lastHp = hpN; // 被打痛了：丢烟雾弹躲
          zjCollide(b); zjMoveV(b, dt);
          for (const it of zj.items) if (!zj.htaken[it.i] && zjItOn(it, el) && Math.hypot(it.x - b.x, it.z - b.z) < ZJ.IT_R && Math.abs((b.y || 0) - zjGnd(it.x, it.z, b.y || 0)) < 1) zjHostPick(G, id, it.i);
        }
      }
      if (now - (b.sent || 0) > ZJ.SEND) { b.sent = now; zjSend(zjMsg(id, b)); }
    }
  }
  const zjMsg = (id, b) => ({ t: 'zjm', id, x: zjNum(b.x, 2), z: zjNum(b.z, 2), y: zjNum(b.yaw, 3), p: zjNum(b.pitch, 2), ...(b.c ? { c: 1 } : {}), ...((b.y || 0) > 0.01 ? { h: zjNum(b.y, 2) } : {}), ...(b.scoped ? { s: 1 } : {}), ...(b.rev > 0 ? { v: 1 } : {}), ...(b.mv > 0.1 ? { m: 1 } : {}) });
  function zjNet(p, m) { // 别人的位置：记下要去哪里和速度，画的时候顺顺地追过去
    const now = performance.now(), dtn = Math.min(0.4, Math.max(0.02, (now - (p.nt || now - 80)) / 1000));
    if (p.tx != null && Math.hypot(m.x - p.tx, m.z - p.tz) < 20) { p.nvx = (m.x - p.tx) / dtn; p.nvz = (m.z - p.tz) / dtn; } else { p.nvx = p.nvz = 0; p.x = m.x; p.z = m.z; }
    p.tx = m.x; p.tz = m.z; p.ty = m.h || 0; p.nt = now; p.yaw = m.y; p.pitch = m.p; p.c = m.c ? 1 : 0; p.scoped = !!m.s; p.rev = m.v ? ZJ.REV : Math.max(0, p.rev || 0); p.mv = m.m ? 1 : 0;
  }
  function zjSmooth(dt, now) {
    for (const [id, p] of Object.entries(zj.pos)) {
      p.rev = Math.max(0, (p.rev || 0) - dt); if (p.tx == null) continue;
      const age = Math.min(0.12, (now - p.nt) / 1000), gx = p.tx + (p.nvx || 0) * age, gz = p.tz + (p.nvz || 0) * age, k = Math.min(1, dt * 14); p.x += (gx - p.x) * k; p.z += (gz - p.z) * k; p.y = (p.y || 0) + ((p.ty || 0) - (p.y || 0)) * Math.min(1, dt * 16); p.walk = (p.walk || 0) + (p.mv ? dt : 0);
    }
  }
  // ── 每一格 ──
  function zjFrame() {
    const G = zjG(); if (!G || !zj) return;
    const now = performance.now(), rdt = Math.min(0.5, (now - zj.last) / 1000), dt = Math.min(0.05, rdt); zj.last = now; zj.rdt = rdt; // rdt：真的过了多久（圈扣血、倒地倒数照真时间算，手机卡也一样）
    if (G.ph === 'play' && zj.round !== G.round) zjNewRound(G); // 新的一局
    if (G.ph === 'play') rel.put('snipe:' + zj.key + ':' + G.round, () => { const { x, z, y, yaw, inv, sc, mag } = zj.me; return { hp: zj.hp, ar: zj.ar, taken: zj.taken, me: { x, z, y, yaw, inv, sc, mag } }; });
    for (const id of Object.keys(G.dead || {})) if (!zj.dead[id]) { zj.dead[id] = 1; zj.hp[id] = 0; }
    if (zj.hs !== role) { zj.hs = role; zjHostSwap(G); }
    const el = zjEl(G), run = G.ph === 'play' && el >= 0 && el < ZJ.R_TIME, m = zj.me, alive = zjAlive(G, me.id);
    for (const id of G.ids) { const p = zjOf(id); if (p) p.kn = zjKn(G, id) ? 1 : 0; }
    zjSmooth(dt, now); zj.hurt = Math.max(0, (zj.hurt || 0) - dt); zj.fogHit = Math.max(0, (zj.fogHit || 0) - dt);
    if (G.ph === 'play' && el < 0) { const n = Math.ceil(-el); if (n <= 3 && fx.once('snc:' + G.seed + ':' + G.round + ':' + n)) sfx.tick(); }
    if (run && fx.once('sngo:' + G.seed + ':' + G.round)) sfx.go();
    if (alive && G.ph === 'play') {
      const kn = !!m.kn; if (kn && m.scoped) { m.scoped = false; zj.scopePid = null; } if (kn) m.c = 0;
      m.bolt = Math.max(0, m.bolt - dt); m.rev = Math.max(0, m.rev - dt); m.kick = Math.max(0, m.kick - dt * 5); if (m.scoped) m.hold += dt;
      if (m.rl > 0) { m.rl -= dt; if (m.rl <= 0) { m.rl = 0; m.mag = ZJ.MAG; sfx.chip(); } }
      // 键盘转头
      const kd = zj.keys; if (kd.arrowleft || kd.arrowright || kd.arrowup || kd.arrowdown) { const k = (m.scoped ? 0.35 : 1.6) * dt; m.yaw += ((kd.arrowleft ? 1 : 0) - (kd.arrowright ? 1 : 0)) * k; m.pitch = clamp(m.pitch + ((kd.arrowup ? 1 : 0) - (kd.arrowdown ? 1 : 0)) * k * 0.7, -1.2, 1.2); }
      m.mv = 0;
      if (run) {
        let jx = (kd.d ? 1 : 0) - (kd.a ? 1 : 0), jy = (kd.s ? 1 : 0) - (kd.w ? 1 : 0); if (zj.joy) { jx = zj.joy.x; jy = zj.joy.y; }
        let mag = Math.hypot(jx, jy); if (mag > 1) { jx /= mag; jy /= mag; mag = 1; }
        if (mag > 0.12) {
          let vx, vz; if (zj.r3) { const f = -jy, s = jx, sy = Math.sin(m.yaw), cy = Math.cos(m.yaw); vx = -sy * f + cy * s; vz = -cy * f - sy * s; } else { vx = jx; vz = jy; } // 3D：跟着你面向的方向；2D：画面上下左右
          const sp = (kn ? ZJ.CRAWL : m.c ? ZJ.CSPD : ZJ.SPD) * (m.scoped ? ZJ.SC_K : 1) * Math.min(1, mag * 1.2); m.x += vx * sp * dt; m.z += vz * sp * dt; m.walk += dt * mag; m.mv = mag;
        }
        if (zj.jq) { zj.jq = 0; if (!kn) zjJump(m); }
        zjCollide(m); zjMoveV(m, dt);
        if (zj.rv) { const t = zjOf(zj.rv.to); if (kn || !t || !zjKn(G, zj.rv.to) || Math.hypot(t.x - m.x, t.z - m.z) > ZJ.REV_R + 0.5) zj.rv = null; else { zj.rv.t += dt; if (zj.rv.t >= ZJ.REVIVE) { const to = zj.rv.to; zj.rv = null; if (role === 'host') zjRevive(G, me.id, to); else zjNow({ t: 'zjrv', id: me.id, to }); } } } // 按住「救」
        if (!kn) for (const it of zj.items) if (!zj.taken[it.i] && !zj.claim[it.i] && zjItOn(it, el) && Math.hypot(it.x - m.x, it.z - m.z) < ZJ.IT_R && Math.abs((m.y || 0) - zjGnd(it.x, it.z, m.y || 0)) < 1) { zj.claim[it.i] = now; if (role === 'host') zjHostPick(G, me.id, it.i); else zjNow({ t: 'zjp', id: me.id, i: it.i }); }
        if (m.scoped && zj.r3 && ZJ.AA) zjAssist(G, dt);
      }
      if (now - zj.sent > ZJ.SEND) { zj.sent = now; zjSend(zjMsg(me.id, m)); }
    } else if (!alive && m.scoped) { m.scoped = false; zj.scopePid = null; }
    if (role === 'host' && G.ph === 'play') {
      if (run) {
        zjBots(G, el, dt, now);
        zj.zt += rdt; if (zj.zt >= 1) { zj.zt = Math.min(1, zj.zt - 1); zjZoneTick(G, el); }
      } else if (el < 0) for (const [id, b] of Object.entries(zj.bots)) if (now - (b.sent || 0) > 300) { b.sent = now; zjSend(zjMsg(id, b)); }
      if (el >= ZJ.R_TIME && zj.ended !== G.round) { zj.ended = G.round; const key = zj.key, hp = {}; G.ids.forEach(id => (hp[id] = zj.hp[id])); const rd = G.round; zjSave(st => { if (!st.g || st.g.ph !== 'play' || st.g.round !== rd) return false; zjRoundEnd(st, 1, hp); }).then(() => { if (zj && zj.key === key && zj.ended === rd) zj.ended = 0; }); }
    }
    if (G.ph === 'play') zjNades(G, Math.min(0.25, rdt)); /* 手雷照真时间飞：每台手机一样 */
    for (const t of zj.tr) t.t += dt; zj.tr = zj.tr.filter(t => t.t < 0.45);
    zjDraw(G, el, dt);
    if (now - zj.hud > 80) { zj.hud = now; zjNews(G, el); zjHud(G, el); }
  }
  function zjAssist(G, dt) { // 开镜时轻轻吸住准星附近（镜框 35% 以内）的敌人胸口，不会太难
    const m = zj.me, o = [m.x, zjEye(m), m.z], thr = (m.sc ? ZJ.SCF2 : ZJ.SCF) * Math.PI / 180 * 0.35; let best = null;
    for (const id of G.ids) { if (!zjFoe(G, me.id, id) || !zjAlive(G, id)) continue; const p = zjOf(id); if (!p) continue; const dx = p.x - o[0], dz = p.z - o[2], dy = zjChest(p) - o[1], yw = Math.atan2(-dx, -dz), pt = Math.atan2(dy, Math.hypot(dx, dz)); let a = yw - m.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); const b = pt - m.pitch, d = Math.hypot(a, b); if (d < thr && (!best || d < best.d) && zjSeen(G, me.id, id)) best = { a, b, d }; }
    if (best) { const k = Math.min(1, dt * 1.5) * ZJ.AA; m.yaw += best.a * k; m.pitch += best.b * k; }
  }
  // ── HUD（DOM，每 80ms 更新一次）──
  function zjAimAtMe(G) { // 有人开镜瞄着我 → 提醒（看他在哪一边）
    const m = zj.me, my = [m.x, zjChest(m), m.z]; let best = null;
    for (const id of G.ids) { if (!zjFoe(G, me.id, id) || !zjUp(G, id)) continue; const p = zjOf(id); if (!p || !p.scoped) continue;
      const e = [p.x, zjEye(p), p.z], dx = my[0] - e[0], dy = my[1] - e[1], dz = my[2] - e[2], d = Math.hypot(dx, dy, dz); if (d < 2 || d > 260) continue;
      const f = zjDir(p.yaw || 0, p.pitch || 0), cs = (f[0] * dx + f[1] * dy + f[2] * dz) / d; if (cs < Math.cos(0.05 + 0.6 / d)) continue;
      if (zjRayCover(e, [dx / d, dy / d, dz / d], d) < d - 0.5) continue; if (zj.smokes.length && zjSmokeHit(e, my)) continue;
      if (!best || d < best.d) best = { d, p }; }
    if (!best) return '';
    return `👁️ 有人开镜瞄你（${zjSideOf(best.p)}）`;
  }
  function zjNews(G, el) {
    if (G.ph === 'play' && el >= 0) { // 📦 空投、👑 头号目标
      const bx = zj.items.find(it => it.ty === 'box'); if (bx && el >= bx.at && el < bx.at + 20 && !zj.boxW && !zj.taken[bx.i]) { zj.boxW = 1; sfx.big(); zjSay('📦 空投来了！先到先得，看地图黄点', 2300, 1); }
      const bs = zjBoss(G); if (bs !== zj.bossW) { zj.bossW = bs; if (bs) { sfx.drum(); zjSay(bs === me.id ? '👑 你打倒 3 个了！大家地图看得到你' : `👑 ${zjNm(bs)} 打倒 3 个了！去地图找他`, 2200, 1); } }
    }
  }
  function zjHud(G, el) {
    const cv = $('#zjCv'); if (!cv) return; const m = zj.me, alive = zjAlive(G, me.id), inG = G.ids.includes(me.id), z = zjZoneAt(G, Math.max(0, el)), dead = inG && !alive && G.ph === 'play';
    cv.classList.toggle('scoped', !!(m.scoped && alive && zj.r3)); cv.classList.toggle('dead', !inG || !alive || G.ph !== 'play'); cv.classList.toggle('flat', !zj.r3);
    const outside = alive && el >= 0 && zjOutside(z, m); cv.classList.toggle('fog', outside && !zj.hurt); cv.classList.toggle('hurt', zj.hurt > 0.05);
    const hp = Math.max(0, Math.round(zj.hp[me.id] != null ? zj.hp[me.id] : ZJ.HP)), ar = Math.round(zj.ar[me.id] || 0);
    const set = (q, f) => { const e = $(q); if (e) f(e); };
    set('#zjHpB', e => (e.style.width = hp + '%')); set('#zjHpT', e => (e.textContent = hp)); set('#zjHpL', e => e.classList.toggle('low', hp <= 45));
    set('#zjArB', e => (e.style.width = (ar / ZJ.AR) * 100 + '%')); set('#zjArT', e => (e.textContent = ar));
    set('#zjAmmo', e => { const h = `${Array.from({ length: ZJ.MAG }, (_, i) => `<i class="${i < m.mag ? '' : 'x'}"></i>`).join('')}<small>${!alive ? '倒下了' : m.rl > 0 ? '换弹中…' : m.bolt > 0 ? '拉栓…' : m.sc ? '🔭 高倍' : '可以开枪'}</small>`; if (e.innerHTML !== h) e.innerHTML = h; });
    const kn = alive && zjKn(G, me.id); cv.classList.toggle('knock', kn);
    set('#zjNade', e => { const inv = m.inv || {}, k = inv[zj.nk] ? zj.nk : inv.frag ? 'frag' : 'smoke', n = inv[k] || 0, h = `<span>${k === 'frag' ? '💣' : '💨'}</span><small>${k === 'frag' ? '手雷' : '烟雾'} ${n}</small>`; e.classList.toggle('no', !n); if (n && zj.nk !== k) zj.nk = k; if (e.innerHTML !== h) e.innerHTML = h; });
    set('#zjNadeSw', e => { const inv = m.inv || {}, both = inv.frag > 0 && inv.smoke > 0, t = `换 ${zj.nk === 'frag' ? '💨' : '💣'}`; e.classList.toggle('on', both); if (e.textContent !== t) e.textContent = t; });
    set('#zjRevive', e => { const to = !kn && alive && G.ph === 'play' && el >= 0 ? zjNearKn(G) : null, on = !!to || !!zj.rv; e.classList.toggle('on', on); if (on) { const t = `🩹 ${zj.rv ? '救人中…' : '按住救'} ${esc(zjName((zj.rv && zj.rv.to) || to).slice(0, 6))}`, sp = e.querySelector('span'); if (sp && sp.textContent !== t) sp.textContent = t; e.style.setProperty('--p', zj.rv ? (zj.rv.t / ZJ.REVIVE).toFixed(3) : 0); } });
    set('#zjAimW', e => { const t = alive && G.ph === 'play' && el >= 0 ? zjAimAtMe(G) : ''; e.classList.toggle('on', !!t); if (t && e.textContent !== t) e.textContent = t; if (t && !zj.aimWarned) { zj.aimWarned = 1; fx.vib(40); } if (!t) zj.aimWarned = 0; });
    const alv = G.ids.filter(id => zjAlive(G, id)).length;
    if (G.kind === 'duel') { const W = k => (G.wins || {})[k] || 0, my = G.team && G.team[me.id] != null ? G.team[me.id] : 0, op = 1 - my, hs = `<i style="color:${ZJ_TC[my]}">${W(String(my))}</i> : <i style="color:${ZJ_TC[op]}">${W(String(op))}</i>`; set('#zjAlive', e => { if (e.innerHTML !== hs) e.innerHTML = hs; }); set('#zjAliveL', e => (e.textContent = `先赢 ${zjWin(G)}`)); } // 对狙：比分（自己那边在左）
    else set('#zjAlive', e => (e.textContent = alv));
    cv.classList.toggle('gyro', !!(zjSet.gyro && !zj.gyroFail));
    set('#zjScope small', e => { const t = zjSet.hold ? '按住开镜 放手打' : m.scoped ? '关镜' : '开镜'; if (e.textContent !== t) e.textContent = t; });
    set('#zjZone', e => { const s = el < 0 ? (G.best === 1 ? '一局定胜负' : `第 ${G.round} / ${G.best} 局`) : z.shrink ? `⭕ 缩圈中 ${Math.ceil(z.left)}s` : z.next ? `⭕ ${Math.ceil(z.wait)}s 后缩圈` : `⏱ ${Math.max(0, Math.ceil(ZJ.R_TIME - el))}s`; if (e.textContent !== s) e.textContent = s; e.classList.toggle('go', !!z.shrink && el >= 0); });
    set('#zjWarn', e => { const on = outside; e.classList.toggle('on', on); if (on) e.textContent = `在雾里！每秒 -${z.dmg}，快进圈`; });
    set('#zjScope', e => { e.classList.toggle('on', !!m.scoped); e.style.setProperty('--cd', (m.bolt / ZJ.BOLT).toFixed(3)); });
    set('#zjFire', e => e.style.setProperty('--cd', (m.rl > 0 ? m.rl / ZJ.RELOAD : m.bolt / ZJ.BOLT).toFixed(3)));
    set('#zjRel', e => e.style.setProperty('--cd', (m.rl / ZJ.RELOAD).toFixed(3)));
    set('#zjCrouch', e => e.classList.toggle('on', !!m.c));
    const nowp = performance.now(); if (zj.feed.some(f => nowp - f.t > 7000)) { zj.feed = zj.feed.filter(f => nowp - f.t <= 7000); zj.feedDirty = 1; }
    if (zj.feedDirty) { zj.feedDirty = 0; set('#zjFeed', e => (e.innerHTML = zj.feed.map(f => `<div class="${f.me ? 'me' : ''}">${f.h}</div>`).join(''))); }
    const spc = G.ph === 'play' && el >= 0 && !alive ? zjSpec(G) : null;
    set('#zjGh', e => { e.classList.toggle('on', !!spc); if (!spc) return; const nowq = performance.now(), cd = Math.ceil((zj.ckN - nowq) / 1000), h1 = `👻 正在看 ${zjNm(spc)}${zj.foe === spc ? ' 😡' : ''}`, b1 = e.querySelector('b'), c = e.querySelector('.ck'); if (b1.innerHTML !== h1) b1.innerHTML = h1; if (c) { const t = cd > 0 ? `🐔 等 ${cd} 秒` : '🐔 丢尖叫鸡'; if (c.textContent !== t) c.textContent = t; c.classList.toggle('no', cd > 0 || !zjFoe(G, me.id, spc)); } });
    // 中间的字：倒数 / 上一局结果 / 你倒下了
    let h = '';
    if (G.ph === 'play' && el < 0) {
      const rd = G.round || 1;
      if (rd > 1 && el < -3.4 && G.kind === 'duel') { const W = k => (G.wins || {})[k] || 0, rw = G.rw; h = `<h5>第 ${rd - 1} 局：${rw == null ? '平手' : esc(zjSide(G, rw)) + ' 赢'}</h5><h4 class="sc"><i style="color:${ZJ_TC[0]}">${W('0')}</i> : <i style="color:${ZJ_TC[1]}">${W('1')}</i></h4><p>${esc(zjSide(G, 0))} vs ${esc(zjSide(G, 1))}</p><p class="m">先赢 ${zjWin(G)} 局 · 满血重来${(G.hlp || []).length ? ' · 落后那边送 🛡️' : ''}</p>`; } // 对狙：大大的比分，然后 3、2、1
      else if (rd > 1 && el < -3.4) { const W = k => (G.wins || {})[k] || 0, rw = G.rw; h = `<h5>第 ${rd - 1} 局：${rw == null ? '平手' : G.team ? ZJ_TN[+rw] + ' 赢' : esc(zjName(rw)) + ' 赢'}</h5><p>${G.team ? `🔴 ${W('0')} : ${W('1')} 🔵` : G.ids.filter(id => W(id)).sort((a, b) => W(b) - W(a)).slice(0, 4).map(id => `${esc(zjName(id).slice(0, 5))} ${W(id)}`).join(' · ') || '还没人赢过'}</p><p class="m">先赢 ${zjWin(G)} 局 · 大家满血重来</p>${(G.hlp || []).length ? `<p class="m">🛡️ 上一局先倒，送护甲：${G.hlp.map(zjNm).join('、')}</p>` : ''}`; }
      else { const tip = zjSet.hold ? '🔭 按住开镜，放手开枪' : '🔭 点一下开镜 · 🔥 开枪', duel = G.kind === 'duel';
        h = `<h4>${Math.ceil(-el)}</h4>${rd === 1 ? `<p>${duel ? `⚔️ 对狙 · 先赢 ${zjWin(G)} 局：${esc(zjSide(G, 0))} vs ${esc(zjSide(G, 1))}` : `最后站着的赢${G.team ? `（你是 ${ZJ_TN[G.team[me.id]] || '观众'}）` : ''}`}</p><p class="m">${tip} · ⚙️ 可以开陀螺仪</p>` : `<p>第 ${rd} 局${duel ? ` · <i style="font-style:normal;color:${ZJ_TC[0]}">${(G.wins || {})['0'] || 0}</i> : <i style="font-style:normal;color:${ZJ_TC[1]}">${(G.wins || {})['1'] || 0}</i>` : ''}</p>`}`; }
    } else if (alive && zjKn(G, me.id)) { const k = (G.kn || {})[me.id], left = Math.max(0, Math.ceil(ZJ.KNOCK - (el - (k ? k.at : el)))); h = `<h5>🆘 你倒地了 · 还有 ${left} 秒</h5><p class="m">慢慢爬去队友那边，队友按住「救」4 秒就起来</p>`; }
    else if (dead) { const d = (G.dead || {})[me.id]; h = `<h5>你倒下了${d && d.n ? ` · 第 ${d.n} 名` : ''}</h5><p class="m">${d && d.by ? `被 ${esc(zjName(d.by))} 打倒` : '被雾吞了'} · 用 🐔 尖叫鸡报仇</p>`; }
    else if (G.ph === 'play' && !inG) h = '<p class="m">你在旁边看</p>';
    const mo = !!h && !(dead && performance.now() - zj.dT > 3200); set('#zjMsg', e => { if (zj.msgH !== h) { zj.msgH = h; e.innerHTML = h; } e.classList.toggle('on', mo); }); // 倒下的字 3 秒后收起来，不要挡着看
    set('#zjSay', e => { const n = zj.note, on = !!n && n.t > performance.now() && !mo && G.ph === 'play'; if (on && e._h !== n.h + n.t) { e._h = n.h + n.t; e.innerHTML = n.h; e.classList.remove('on'); void e.offsetWidth; } e.classList.toggle('on', on); });
    { const n = performance.now(); if (!(n - zj.mnT < 45)) { zj.mnT = n; zjMini(G, el, z); } } /* 小地图一秒画 20 次就够 */
  }
  function zjMini(G, el, z) { // 小地图：岛、圈、下一圈、自己、队友、刚开枪的人（红点）
    const c = $('#zjMap'); if (!c) return; const W = c.clientWidth || 84, dpr = Math.min(2, window.devicePixelRatio || 1); if (c.width !== Math.round(W * dpr)) { c.width = c.height = Math.round(W * dpr); }
    const x = c.getContext('2d'), k = W / 2 / (zj.R + 6), X = v => W / 2 + v * k; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, W);
    x.fillStyle = '#2f8fae'; x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, 7); x.fill();
    x.fillStyle = '#6fae4c'; x.beginPath(); x.arc(W / 2, W / 2, zj.R * k, 0, 7); x.fill();
    x.fillStyle = 'rgba(120,52,40,.85)'; for (const b of zj.map.blds) x.fillRect(X(b.x0), X(b.z0), b.w * k + 0.5, b.d * k + 0.5);
    if (el >= 0 || G.round) { x.save(); x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, 7); x.moveTo(X(z.x) + Math.max(0, z.r) * k, X(z.z)); x.arc(X(z.x), X(z.z), Math.max(0, z.r) * k, 0, 7, true); x.fillStyle = 'rgba(120,40,170,.4)'; x.fill(); x.restore(); x.strokeStyle = '#e9f3ff'; x.lineWidth = 1.2; x.beginPath(); x.arc(X(z.x), X(z.z), Math.max(0.5, z.r * k), 0, 7); x.stroke(); if (z.next) { x.setLineDash([3, 3]); x.strokeStyle = 'rgba(246,226,168,.8)'; x.beginPath(); x.arc(X(z.next.x), X(z.next.z), Math.max(0.5, z.next.r * k), 0, 7); x.stroke(); x.setLineDash([]); } }
    for (const id of G.ids) { if (id === me.id || !zjAlive(G, id)) continue; const p = zjOf(id); if (!p) continue; const ally = !zjFoe(G, me.id, id), bs = zj.bossW === id; if (!ally && !(p.rev > 0) && !bs) continue; x.fillStyle = ally ? ZJ_TC[G.team[id]] || '#4c7dff' : bs ? '#ffd23c' : '#ff3b2a'; x.beginPath(); x.arc(X(p.x), X(p.z), ally ? 2.5 : bs ? 3.6 : 2.6, 0, 7); x.fill(); if (bs) { x.font = '9px sans-serif'; x.textAlign = 'center'; x.fillText('👑', X(p.x), X(p.z) - 4); } }
    for (const it of zj.items) if (it.at && el >= it.at && !zj.taken[it.i] && (el * 2 | 0) % 2) { x.fillStyle = '#ffe14d'; x.strokeStyle = '#5a3a00'; x.lineWidth = 1; x.fillRect(X(it.x) - 3, X(it.z) - 3, 6, 6); x.strokeRect(X(it.x) - 3, X(it.z) - 3, 6, 6); }
    const m = zj.me; if (zjAlive(G, me.id)) { x.save(); x.translate(X(m.x), X(m.z)); x.rotate(-m.yaw); x.fillStyle = '#ffe08a'; x.beginPath(); x.moveTo(0, -5); x.lineTo(3.6, 3.5); x.lineTo(-3.6, 3.5); x.closePath(); x.fill(); x.restore(); }
  }
  // ── 画：3D 或 2D；名字 / 字 画在上面那层 2D ──
  function zjDraw(G, el, dt) {
    const cv = zj.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (zj.r3 && el > 1 && dt > 0) { zj.ema = (zj.ema || 0.016) * 0.97 + Math.min(0.2, zj.rdt || dt) * 0.03; /* 用真的帧时间（夹过 0.05 的永远到不了 0.055） */ if (zj.ema > ZJ.SLOW) zj3Off(); } // 太卡（< 18 帧）就换 2D：顺比好看重要
    gfxMkGo(zj); let P; if (zj.r3) { P = zj3Draw(G, el, dt); if (gfxWait(zj.r3)) P = zj2Draw(ctx, G, el, dt, W, H); else ctx.clearRect(0, 0, W, H); if (!P) return; } else P = zj2Draw(ctx, G, el, dt, W, H);
    zjOverlay(ctx, G, P, dt, W, H);
  }
  function zjOverlay(ctx, G, P, dt, W, H) { // 名字（看得到的人才有）、伤害数字
    const m = zj.me, myAlive = zjAlive(G, me.id);
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)';
    if (zj.r3) for (const id of G.ids) {
      if (id === me.id || !zjAlive(G, id)) continue; const p = zjOf(id); if (!p) continue; const ally = !zjFoe(G, me.id, id), d = Math.hypot(p.x - m.x, p.z - m.z);
      if (!ally && (!myAlive ? d > 90 && id !== zj.sp : (d > (m.scoped ? 160 : 55) || !zjSeen(G, me.id, id)))) continue;
      const q = P(p.x, (p.y || 0) + (p.kn ? 0.8 : p.c ? 1.35 : 1.9) + 0.3, p.z); if (q.z > 1 || q.z < -1 || q.x < -40 || q.x > W + 40) continue;
      const s = (zj.bossW === id ? '👑' : zj.foe === id ? '😡' : '') + pname(id).slice(0, 6), hp = Math.max(0, zj.hp[id] != null ? zj.hp[id] : ZJ.HP);
      rcText(ctx, s, q.x, q.y - 7, 11, 700, ally ? (ZJ_TC[G.team[id]] || '#9cc0ff') : '#ffd9d2', 'rgba(0,0,0,.75)');
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(q.x - 17, q.y - 3, 34, 4); ctx.fillStyle = ally ? '#7ec8ff' : hp > 45 ? '#8fe3a8' : '#ff7b6b'; ctx.fillRect(q.x - 17, q.y - 3, 34 * hp / ZJ.HP, 4);
    }
    ctx.textBaseline = 'middle'; const nw = performance.now();
    for (const id in zj.ckT) { if (zj.ckT[id] < nw || (id === me.id && zj.r3) || !zjAlive(G, id)) continue; const p = zjOf(id), q = p && P(p.x, (p.y || 0) + 2.5, p.z); if (!q || q.z > 1) continue; ctx.font = '26px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('🐔', q.x, q.y - 14 - Math.abs(Math.sin(nw / 110)) * 9); } // 尖叫鸡：隔着墙也看得到
    for (const it of zj.items) { if (!it.at || zj.taken[it.i]) continue; const e0 = zjEl(G); if (e0 < it.at) continue; const y = Math.max(0, (it.at + ZJ.DROPF - e0) * 6), q = P(it.x, y + 2.6, it.z), d = Math.round(Math.hypot(it.x - m.x, it.z - m.z)); if (q.z > 1 || q.x < 0 || q.x > W) continue; ctx.font = '800 12px sans-serif'; ctx.lineWidth = 3; ctx.strokeText(`📦 ${d} 米`, q.x, q.y); ctx.fillStyle = '#ffe14d'; ctx.fillText(`📦 ${d} 米`, q.x, q.y); }
    if (zj.hitD && zj.hitD.t > nw && zj.r3 && myAlive) { const a = -(zj.hitD.a - m.yaw), R = Math.min(W, H) * 0.3; ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(a); ctx.globalAlpha = Math.min(1, (zj.hitD.t - nw) / 500); ctx.fillStyle = '#ff4a3d'; ctx.beginPath(); ctx.moveTo(0, -R - 16); ctx.quadraticCurveTo(26, -R - 6, 40, -R + 8); ctx.quadraticCurveTo(0, -R - 2, -40, -R + 8); ctx.quadraticCurveTo(-26, -R - 6, 0, -R - 16); ctx.fill(); ctx.restore(); } // 哪一边打来的
    ctx.strokeStyle = 'rgba(0,0,0,.75)';
    for (const e of zj.fx) { e.t += dt; const q = P(e.x, e.y, e.z); if (q.z > 1) continue; ctx.globalAlpha = Math.max(0, 1 - e.t / 1.1); ctx.font = `900 ${e.big ? 22 : 16}px sans-serif`; ctx.lineWidth = 4; ctx.strokeText(e.txt, q.x, q.y - e.t * 34); ctx.fillStyle = e.c; ctx.fillText(e.txt, q.x, q.y - e.t * 34); }
    ctx.globalAlpha = 1; zj.fx = zj.fx.filter(e => e.t < 1.1);
  }
  function zj2Draw(ctx, G, el, dt, W, H) { // 2D 俯视（3D 载不到 / 太卡）：北在上，你看的方向有一条线；开镜 = 看更远
    const m = zj.me, alive = zjAlive(G, me.id), sc = !!(m.scoped && alive), s = (sc ? 2.4 : 6) * clamp(Math.min(W, H) / 390, 0.75, 1.6), M = zj.map, now = performance.now() / 1000;
    let tx, tz; if (alive) { const D = Math.min(W, H) / s, f = sc ? 0.34 : 0.14; tx = m.x - Math.sin(m.yaw) * D * f; tz = m.z - Math.cos(m.yaw) * D * f; } else { const q = el >= 0 && G.ph === 'play' && zjSpec(G), p = q && zjOf(q), z = p || zjZoneAt(G, Math.max(0, el)); tx = z.x; tz = z.z; }
    if (!zj.cam) zj.cam = { x: tx, z: tz }; const kc = Math.min(1, dt * 8); zj.cam.x += (tx - zj.cam.x) * kc; zj.cam.z += (tz - zj.cam.z) * kc;
    const X = x => W / 2 + (x - zj.cam.x) * s, Y = z => H / 2 + (z - zj.cam.z) * s;
    ctx.fillStyle = '#3fb4d2'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f0dca4'; ctx.beginPath(); ctx.arc(X(0), Y(0), (zj.R + 3) * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#86c65c'; ctx.beginPath(); ctx.arc(X(0), Y(0), (zj.R - 4) * s, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(66,138,48,.7)'; for (const g of M.grass) { ctx.beginPath(); ctx.arc(X(g.x), Y(g.z), g.r * s, 0, 7); ctx.fill(); }
    { const k = zjDuck(G, Math.max(0, el)); ctx.font = `${Math.round(5 * s)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('🦆', X(k.x), Y(k.z)); }
    for (const it of zj.items) { if (zj.taken[it.i] || (it.at && el < it.at + ZJ.DROPF)) continue; const b = Math.sin(now * 3 + it.i) * 1.5; ctx.fillStyle = 'rgba(246,226,168,.9)'; ctx.beginPath(); ctx.arc(X(it.x), Y(it.z) + b, Math.max(7, 0.9 * s), 0, 7); ctx.fill(); ctx.font = `${Math.round(Math.max(10, 1.1 * s))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ZJ_IT[it.ty].e, X(it.x), Y(it.z) + b); }
    // 人（看得到的才画）
    for (const id of G.ids) {
      const p = zjOf(id); if (!p) continue; const mine = id === me.id, dead = !zjAlive(G, id); if (dead && !mine) { if (!zj.dead[id]) continue; }
      if (!mine && !dead && alive && !zjSeen(G, me.id, id)) continue; if (mine && dead) continue;
      const x = X(p.x), y = Y(p.z), r = Math.max(5, 0.45 * s), ally = !zjFoe(G, me.id, id);
      if (!dead) { const yw = mine ? m.yaw : p.yaw || 0, L = (p.scoped ? 9 : 4.5) * s, hw = p.scoped ? 0.12 : 0.4; ctx.fillStyle = mine ? 'rgba(246,226,168,.16)' : ally ? 'rgba(120,170,255,.16)' : p.scoped ? 'rgba(255,70,60,.3)' : 'rgba(255,120,110,.18)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.sin(yw - hw) * L, y - Math.cos(yw - hw) * L); ctx.lineTo(x - Math.sin(yw + hw) * L, y - Math.cos(yw + hw) * L); ctx.closePath(); ctx.fill(); zj.wedges = (zj.wedges || 0) + 1; } // 看的方向（扇形）；开镜 = 红色长条
      ctx.globalAlpha = dead ? 0.35 : 1; ctx.fillStyle = mine ? '#ffe08a' : ally ? (ZJ_TC[G.team[id]] || '#4c7dff') : '#e5484d'; ctx.beginPath(); ctx.arc(x, y, r * (p.c ? 0.85 : 1), 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.5; ctx.stroke(); { const hd = zjHead(id, zjMood(G, id, p, dead, el)), z = r * 2.7 * (p.c ? 0.85 : 1); if (hd) ctx.drawImage(hd, x - z / 2, y - z * 0.56, z, z); }
      if (!dead) { ctx.strokeStyle = mine ? '#ffe08a' : 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.sin(p.yaw) * r * 2, y - Math.cos(p.yaw) * r * 2); ctx.stroke(); }
      if (p.kn && !dead) { ctx.font = `${Math.round(Math.max(11, r * 1.6))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🆘', x + r * 1.4, y - r * 1.2); }
      if (!mine && !dead) { ctx.font = '700 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; const nm = pname(id).slice(0, 5); ctx.strokeText(nm, x, y - r * 1.5 - 2); ctx.fillStyle = '#fff'; ctx.fillText(nm, x, y - r * 1.5 - 2); }
      ctx.globalAlpha = 1;
    }
    for (const t of M.trees) { ctx.fillStyle = 'rgba(52,122,58,.92)'; ctx.beginPath(); ctx.arc(X(t.x), Y(t.z), 1.5 * s, 0, 7); ctx.fill(); }
    const inR = o => m.x > o.x0 && m.x < o.x1 && m.z > o.z0 && m.z < o.z1 && (m.y || 0) < o.y0; // 我在这个屋顶下面
    for (const b of M.box) { if (b.k === 'rf') continue; ctx.fillStyle = b.k === 'st' ? '#e8cfa4' : b.k === 'hw' ? '#a8795a' : '#d9c49a'; ctx.fillRect(X(b.x0), Y(b.z0), b.w * s, b.d * s); }
    for (const b of M.box) { if (b.k !== 'rf') continue; ctx.globalAlpha = inR(b) ? 0.1 : 0.42; ctx.fillStyle = '#ff7b6b'; ctx.fillRect(X(b.x0), Y(b.z0), b.w * s, b.d * s); ctx.globalAlpha = 1; ctx.strokeStyle = '#8a3a30'; ctx.lineWidth = 2; ctx.strokeRect(X(b.x0), Y(b.z0), b.w * s, b.d * s); } // 屋顶半透明：看得到里面的人
    for (const n of zj.nades) { ctx.fillStyle = n.k === 'frag' ? '#3f5a2a' : '#c9ccd0'; ctx.beginPath(); ctx.arc(X(n.p[0]), Y(n.p[2]) - n.p[1] * s * 0.4, Math.max(3, 0.25 * s), 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke(); }
    for (const c of zj.smokes) { ctx.fillStyle = `rgba(205,205,198,${Math.min(0.9, c.r / ZJ.SMOKE_R)})`; ctx.beginPath(); ctx.arc(X(c.x), Y(c.z), c.r * s, 0, 7); ctx.fill(); } // 烟雾
    for (const b of zj.boom) { ctx.fillStyle = `rgba(255,150,50,${Math.max(0, 0.8 - b.t)})`; ctx.beginPath(); ctx.arc(X(b.x), Y(b.z), ZJ.FRAG_R * s * Math.min(1, 0.4 + b.t * 3), 0, 7); ctx.fill(); }
    for (const o of M.rocks) { ctx.fillStyle = '#b4b8c4'; ctx.beginPath(); ctx.arc(X(o.x), Y(o.z), o.r * s, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(X(o.x - o.r * 0.25), Y(o.z - o.r * 0.25), o.r * 0.45 * s, 0, 7); ctx.fill(); }
    // 弹道
    for (const t of zj.tr) { ctx.globalAlpha = Math.max(0, 1 - t.t / 0.45); ctx.strokeStyle = t.mine ? '#fff3c4' : '#ffb08a'; ctx.lineWidth = t.mine ? 2.5 : 2; ctx.beginPath(); ctx.moveTo(X(t.o[0]), Y(t.o[2])); ctx.lineTo(X(t.e[0]), Y(t.e[2])); ctx.stroke(); } ctx.globalAlpha = 1;
    // 圈：外面一层雾
    const z = zjZoneAt(G, Math.max(0, el)); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.moveTo(X(z.x) + Math.max(0, z.r) * s, Y(z.z)); ctx.arc(X(z.x), Y(z.z), Math.max(0, z.r) * s, 0, 7, true); ctx.fillStyle = 'rgba(110,40,160,.32)'; ctx.fill('evenodd'); ctx.restore();
    ctx.strokeStyle = '#dceaff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(z.x), Y(z.z), Math.max(0.5, z.r * s), 0, 7); ctx.stroke();
    if (z.next) { ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(246,226,168,.7)'; ctx.beginPath(); ctx.arc(X(z.next.x), Y(z.next.z), Math.max(0.5, z.next.r * s), 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    // 瞄准线
    if (alive) { const a = zjAim(), L = sc ? 140 : 45, d = zjDir(a[0], 0); ctx.strokeStyle = sc ? 'rgba(255,90,70,.85)' : 'rgba(246,226,168,.55)'; ctx.setLineDash(sc ? [] : [6, 6]); ctx.lineWidth = sc ? 1.5 : 1.5; ctx.beginPath(); ctx.moveTo(X(m.x), Y(m.z)); ctx.lineTo(X(m.x + d[0] * L), Y(m.z + d[2] * L)); ctx.stroke(); ctx.setLineDash([]); }
    return (x, y, zz) => ({ x: X(x), y: Y(zz) - y * s * 0.4, z: 0 });
  }
  // ── 3D ──
  function zjGroundCanvas() { // 岛的地面：沙滩、草地、草丛（深色）、房子的水泥地、小路
    const N = 1024, R = zj.R + 4, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), k = N / (2 * R), X = v => (v + R) * k, M = zj.map;
    x.fillStyle = '#f3dfa6'; x.fillRect(0, 0, N, N);
    const g = x.createRadialGradient(N / 2, N / 2, (zj.R - 9) * k, N / 2, N / 2, (zj.R - 2) * k); g.addColorStop(0, '#86c95a'); g.addColorStop(1, '#f3dfa6'); x.fillStyle = g; x.beginPath(); x.arc(N / 2, N / 2, (zj.R - 2) * k, 0, 7); x.fill();
    let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9000; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (zj.R - 8); const fl = i % 9 === 0; x.fillStyle = fl ? ['#fff6d8', '#ffd0dc', '#ffe27a'][i % 3] : rnd() < 0.5 ? 'rgba(48,120,40,.22)' : 'rgba(236,255,170,.22)'; if (fl) { x.beginPath(); x.arc(X(Math.cos(a) * d), X(Math.sin(a) * d), 1.6, 0, 7); x.fill(); continue; } x.fillRect(X(Math.cos(a) * d), X(Math.sin(a) * d), 2 + rnd() * 4, 1 + rnd() * 3); }
    x.strokeStyle = 'rgba(240,214,156,.8)'; x.lineCap = 'round'; x.lineWidth = 2.4 * k; const B = M.blds.slice().sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x)); x.beginPath(); B.forEach((b, i) => (i ? x.lineTo(X(b.x), X(b.z)) : x.moveTo(X(b.x), X(b.z)))); x.closePath(); x.stroke();
    for (const gr of M.grass) { x.fillStyle = 'rgba(74,152,54,.85)'; x.beginPath(); x.arc(X(gr.x), X(gr.z), gr.r * k, 0, 7); x.fill(); }
    for (const b of M.blds) { x.fillStyle = '#ead6b0'; x.fillRect(X(b.x0 - 1.2), X(b.z0 - 1.2), (b.w + 2.4) * k, (b.d + 2.4) * k); }
    return c;
  }
  function zj3Off() { if (!zj || !zj.r3) return; zjManOff(zj.r3); try { zj.r3.renderer.dispose(); zj.r3.renderer.domElement.remove(); } catch {} zj.r3 = null; zj.no3d = 1; zj.cam = null; fx.toast('手机有点卡，换成 2D 画面（比较顺）'); }
  function zj3Init() { if (zj && !zj.r3 && !zj.mk3 && !zj.no3d && window.THREE) zj.mk3 = zj3InitG(); } // 一格做一点（gfxMkGo）
  function* zj3InitG() { // 起 3D：海、岛、石头、矮墙、小房子、树、高草、圈、手上的枪
    const T = THREE, M = zj.map; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch { zj.no3d = 1; return; } zj.mkR = renderer;
    yield; renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    yield; const scene = new T.Scene(); scene.background = new T.Color(0xe2f6ff); const sky = rcSky('#3fa9ec', '#a6e0fb', '#e2f6ff', 0.55); scene.add(sky); scene.fog = new T.Fog(0xcdeefb, 90, 400);
    yield; const cam = new T.PerspectiveCamera(60, 1, 0.05, 900); cam.rotation.order = 'YXZ'; scene.add(cam);
    yield; scene.add(new T.HemisphereLight(0xffffff, 0xc9c08a, 1.05)); const sun = new T.DirectionalLight(0xfff0cc, 1.1); sun.position.set(-60, 70, 40); scene.add(sun);
    yield; const L = c => new T.MeshLambertMaterial({ color: c }), obj = new T.Object3D();
    yield; const tint = new T.Color(), inst = (geo, mat, list, f, cl) => { if (!list.length) return null; const im = new T.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => { obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.set(1, 1, 1); f(obj, q, i); obj.updateMatrix(); im.setMatrixAt(i, obj.matrix); if (cl) im.setColorAt(i, tint.set(cl[i % cl.length])); }); scene.add(im); return im; }; // 一样的东西一次画完（手机比较顺）
    yield; const water = new T.Mesh(new T.PlaneGeometry(1600, 1600), new T.MeshBasicMaterial({ color: 0x2b93ae })); water.rotation.x = -Math.PI / 2; water.position.y = -0.5; water.renderOrder = 8; scene.add(water);
    yield; const tex = new T.CanvasTexture(zjGroundCanvas()); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    yield; const isl = new T.Mesh(new T.CircleGeometry(zj.R + 4, 80), new T.MeshLambertMaterial({ map: tex })); isl.rotation.x = -Math.PI / 2; isl.renderOrder = 5; scene.add(isl); /* 近的先画，地、海、天最后画：被挡住的不用涂 */
    yield; const rim = new T.Mesh(new T.CylinderGeometry(zj.R + 4, zj.R + 10, 1, 80, 1, true), L(0xe8cf92)); rim.position.y = -0.5; scene.add(rim);
    yield; let s = 21; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    yield; const hills = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283 + rnd(), d = 280 + rnd() * 90; return [Math.cos(a) * d, Math.sin(a) * d, 30 + rnd() * 40, 25 + rnd() * 35]; });
    yield; inst(new T.SphereGeometry(1, 10, 5, 0, 6.2832, 0, 1.5708), new T.MeshBasicMaterial({ color: 0xc4c8d8 }), hills, (o, [x, z, w, h]) => { o.position.set(x, -1, z); o.scale.set(w, h * 0.8, w); }, [0x8fd3a0, 0x7cc4a8, 0xa8dc92]);
    yield; const cl = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + rnd() * 0.4, d = 210 + rnd() * 90, y = 62 + rnd() * 34, k = 9 + rnd() * 7; for (const [u, v, q] of [[0, 0, 1], [1.1, -0.25, 0.72]]) cl.push([Math.cos(a) * d - Math.sin(a) * u * k, y + v * k, Math.sin(a) * d + Math.cos(a) * u * k, k * q]); }
    yield; inst(rcIdx(new T.IcosahedronGeometry(1, 1)), new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), cl, (o, [x, y, z, k]) => { o.position.set(x, y, z); o.scale.set(k * 1.25, k * 0.62, k * 1.25); }); // 云
    yield; inst(new T.DodecahedronGeometry(1, 0), L(0xffffff), M.rocks, (o, r) => { o.position.set(r.x, r.r * 0.45, r.z); o.rotation.set(r.a, r.a * 2, 0); o.scale.set(r.r, r.r * 0.9, r.r); }, [0xb9bdc9, 0xc9c3b8, 0xa9b4c4]);
    yield; const bxF = (o, q) => { o.position.set(q.x, (q.y0 + q.h) / 2, q.z); o.scale.set(q.w, q.h - q.y0, q.d); }, K = k => M.box.filter(o => o.k === k), B1 = new T.BoxGeometry(1, 1, 1);
    yield; inst(B1, L(0xffffff), K('w'), bxF, [0xf2d9a8, 0xf5e6c8, 0xe9c79a]); inst(B1, L(0xfff0d6), K('hw'), bxF); inst(B1, L(0xffffff), K('rf'), bxF, [0xff7b6b, 0x5db4ff, 0xffc85a, 0x79cf8a, 0xb79bff]); inst(B1, L(0xdcae78), K('st'), bxF); // 矮墙、房子的墙、屋顶、楼梯
    yield; inst(new T.CylinderGeometry(0.2, 0.3, 1, 6), L(0x9a6a44), M.trees, (o, t) => { o.position.set(t.x, t.h * 0.22, t.z); o.scale.set(1, t.h * 0.44, 1); });
    yield; inst(rcIdx(new T.IcosahedronGeometry(1, 1)), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), M.trees, (o, t) => { o.position.set(t.x, t.h * 0.66, t.z); o.scale.set(1.75, t.h * 0.34, 1.75); o.rotation.y = t.x; }, [0x5fbf5a, 0x7fd06a, 0x4fae62, 0xffa9c4]); // 圆圆的树
    yield; const blades = []; for (const g of M.grass) { const n = Math.round(g.r * g.r * 1.4); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * g.r; blades.push([g.x + Math.cos(a) * d, g.z + Math.sin(a) * d, 0.8 + rnd() * 0.5, rnd() * 6]); } }
    yield; inst(new T.ConeGeometry(0.16, 1.25, 3), L(0x7fcf4c), blades, (o, [x, z, k, r]) => { o.position.set(x, 0.62 * k, z); o.scale.set(1, k, 1); o.rotation.set(0, r, (r - 3) * 0.05); });
    yield; const zwG = new T.CylinderGeometry(1, 1, 1, 96, 1, true); { const p = zwG.attributes.position, c = new Float32Array(p.count * 4).fill(1); for (let i = 0; i < p.count; i++) c[i * 4 + 3] = p.getY(i) > 0 ? 0 : 1; zwG.setAttribute('color', new T.BufferAttribute(c, 4)); } /* 雾墙往上慢慢变透明，天上不会有一条线 */ const zw = new T.Mesh(zwG, new T.MeshBasicMaterial({ color: 0xa06bff, vertexColors: true, transparent: true, opacity: 0.42, side: T.DoubleSide, forceSinglePass: true, depthWrite: false, fog: false })); zw.scale.set(zj.E, 60, zj.E); zw.position.y = 30; scene.add(zw);
    yield; const nr = new T.Mesh(new T.RingGeometry(0.99, 1, 96), new T.MeshBasicMaterial({ color: 0xf6e2a8, transparent: true, opacity: 0.6, side: T.DoubleSide, forceSinglePass: true, depthWrite: false, fog: false })); nr.rotation.x = -Math.PI / 2; nr.position.y = 0.06; scene.add(nr);
    // 手上的枪（第一人称）
    yield; const gun = new T.Group(), vc = new T.MeshLambertMaterial({ vertexColors: true }), HP = Math.PI / 2, sk = new T.Color(pcolor(me.id));
    yield; const gunG = zjGunG(0); gun.add(new T.Mesh(zjGunG(sk), vc)); // 一次画完：玩具狙击枪 + 自己的手
    yield; const duckG = rcMerge([[new T.SphereGeometry(1, 12, 8), 0xffd83a, 0, 0.55, 0, 2.3, 1.5, 3], [new T.ConeGeometry(0.8, 1.6, 6), 0xffd83a, 0, 1.5, -2.7, 1, 1, 1, -0.9], [new T.SphereGeometry(1.35, 12, 8), 0xffe25a, 0, 3, 1.7], [new T.SphereGeometry(0.5, 8, 5), 0xff8a2b, 0, 2.75, 3.05, 1.2, 0.5, 1.1], [new T.SphereGeometry(0.2, 6, 5), 0x1f1a2e, 0.62, 3.4, 2.75], [new T.SphereGeometry(0.2, 6, 5), 0x1f1a2e, -0.62, 3.4, 2.75], [new T.SphereGeometry(0.8, 8, 6), 0xf5c21e, 2, 0.9, -0.3, 0.5, 0.8, 1.7], [new T.SphereGeometry(0.8, 8, 6), 0xf5c21e, -2, 0.9, -0.3, 0.5, 0.8, 1.7]]), duck = new T.Mesh(duckG, vc); scene.add(duck);
    yield; const crate = new T.Mesh(rcMerge([[new T.BoxGeometry(1.3, 1, 1.3), 0xffa53d, 0, 0.5, 0], [new T.BoxGeometry(1.36, 1.04, 0.3), 0xfff3d0, 0, 0.5, 0], [new T.BoxGeometry(0.3, 1.04, 1.36), 0xfff3d0, 0, 0.5, 0], [new T.SphereGeometry(0.22, 7, 5), 0xe5484d, 0.18, 1.12, 0], [new T.SphereGeometry(0.22, 7, 5), 0xe5484d, -0.18, 1.12, 0]]), vc), chute = new T.Mesh(rcMerge([[new T.SphereGeometry(1, 12, 5, 0, 6.2832, 0, 1.35), 0xff6b7d, 0, 3.6, 0, 2.6, 1.6, 2.6], ...[0, 1, 2, 3].map(i => [new T.CylinderGeometry(0.02, 0.02, 3.2, 3), 0xffffff, Math.sin(i * HP + 0.78) * 1.4, 2.5, Math.cos(i * HP + 0.78) * 1.4, 1, 1, 1, Math.cos(i * HP + 0.78) * 0.5, 0, -Math.sin(i * HP + 0.78) * 0.5])]), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, forceSinglePass: true })); crate.add(chute); crate.visible = false; scene.add(crate);
    yield; gun.position.set(0.17, -0.17, -0.42); gun.scale.setScalar(0.8); cam.add(gun);
    yield; const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,238,150,.95)'); g.addColorStop(1, 'rgba(255,190,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    yield; const flash = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false })); flash.scale.set(0.35, 0.35, 1); flash.position.set(0, 0.03, -1.2); flash.visible = false; gun.add(flash);
    yield; const trGeo = new T.CylinderGeometry(0.018, 0.018, 1, 4); trGeo.translate(0, 0.5, 0);
    yield; const trs = Array.from({ length: 12 }, () => { const mm = new T.Mesh(trGeo, new T.MeshBasicMaterial({ color: 0xffa21e, transparent: true, opacity: 0.9, depthWrite: false, fog: false })); mm.visible = false; scene.add(mm); return mm; });
    yield; const puffs = Array.from({ length: 12 }, () => { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, color: 0xfff2cc })); sp.visible = false; scene.add(sp); return sp; });
    yield; const smTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(232,236,244,.88)'); g.addColorStop(1, 'rgba(214,222,236,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    yield; const smk = Array.from({ length: 40 }, () => { const sp = new T.Sprite(new T.SpriteMaterial({ map: smTex, transparent: true, depthWrite: false, fog: false })); sp.visible = false; scene.add(sp); return sp; }); // 烟雾
    yield; const ndM = { frag: L(0xff5d4a), smoke: L(0xf4f6fa) }, ndG = new T.SphereGeometry(0.13, 8, 6), nds = Array.from({ length: 8 }, () => { const mm = new T.Mesh(ndG, ndM.frag); mm.visible = false; scene.add(mm); return mm; });
    yield; const bmT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (const [R, q, cc] of [[62, 40, '#ff7a2b'], [48, 30, '#ffc93d'], [32, 19, '#fffbe6']]) { x.fillStyle = cc; x.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, k = i % 2 ? q : R * (i % 4 ? 0.88 : 1); x.lineTo(64 + Math.cos(a) * k, 64 + Math.sin(a) * k); } x.closePath(); x.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })(), bms = Array.from({ length: 4 }, () => { const sp = new T.Sprite(new T.SpriteMaterial({ map: bmT, transparent: true, depthWrite: false, fog: false })); sp.visible = false; scene.add(sp); return sp; }); // 爆炸火光
    renderer.jkSoft().domElement.className = 'sn3d';
    zj.r3 = { renderer, scene, cam, sky, gun, flash, trs, puffs, zw, nr, smk, nds, ndM, bms, gunG, vc, duck, crate, chute, shG: new T.CircleGeometry(0.44, 14), rgG: new T.RingGeometry(0.42, 0.54, 20), shM: new T.MeshBasicMaterial({ color: 0x1c3a1a, transparent: true, opacity: 0.32, depthWrite: false }), pl: {}, it: {}, W: 0, H: 0, T, glowTex, up: new T.Vector3(0, 1, 0), dv: new T.Vector3(), v: new T.Vector3() };
    const cv = $('#zjCv'); if (cv) cv.insertBefore(renderer.domElement, cv.firstChild);
  }
  function zjGunG(hand) { // 玩具狙击枪（枪口朝 -Z）；hand = 自己的颜色 → 第一人称连手一起
    const T = THREE, H = Math.PI / 2, B = (w, h, d) => new T.BoxGeometry(w, h, d), C = (a, b, h, n) => new T.CylinderGeometry(a, b, h, n || 8), L = [[B(0.075, 0.11, 0.42), 0xff8f3a, 0, -0.02, 0.08], [B(0.08, 0.15, 0.08), 0xffc24d, 0, -0.03, 0.3], [B(0.07, 0.085, 0.34), 0x4a5a9a, 0, 0.015, -0.28], [B(0.05, 0.13, 0.06), 0x4a5a9a, 0, -0.11, -0.06, 1, 1, 1, 0.3], [C(0.02, 0.022, 0.72), 0x5d6db0, 0, 0.03, -0.78, 1, 1, 1, H], [C(0.036, 0.036, 0.09), 0xffd45a, 0, 0.03, -1.13, 1, 1, 1, H], [C(0.036, 0.036, 0.24), 0x2f3a6b, 0, 0.11, -0.26, 1, 1, 1, H], [C(0.048, 0.036, 0.06), 0x6fe0ff, 0, 0.11, -0.4, 1, 1, 1, H], [C(0.04, 0.04, 0.04), 0x6fe0ff, 0, 0.11, -0.13, 1, 1, 1, H], [B(0.016, 0.04, 0.05), 0xffd45a, 0.05, 0.04, -0.14]];
    if (hand) L.push([new T.SphereGeometry(0.062, 8, 6), 0xffd2ae, -0.01, -0.055, -0.44], [C(0.05, 0.07, 0.42), hand, -0.06, -0.23, -0.33, 1, 1, 1, -0.6, 0, -0.25], [new T.SphereGeometry(0.06, 8, 6), 0xffd2ae, 0.015, -0.1, -0.02], [C(0.055, 0.08, 0.32), hand, 0.09, -0.2, 0.13, 1, 1, 1, -0.95, 0, 0.45]);
    return rcMerge(L);
  }
  function zj3Man(id) { // 一个人：大家自己的人物（一次画完、远的自己变简单）+ 玩具枪 + 脚下影子（组队 = 队伍颜色的圈）
    const r3 = zj.r3, T = r3.T, g = new T.Group(), G = zjG(), tm = G && G.team && G.team[id] != null ? G.team[id] : null, a = chx3(id, { h: 1.84, even: true, ring: false, shadow: false, outline: false, lod: 1, fast: true, team: tm });
    a.g.rotation.y = Math.PI; g.add(a.g); const gun = new T.Mesh(r3.gunG, r3.vc); gun.rotation.y = Math.PI; gun.scale.setScalar(0.92); gun.position.set(0, 0.02, 0.02); a.hr.add(gun);
    const glint = new T.Sprite(new T.SpriteMaterial({ map: r3.glowTex, transparent: true, depthWrite: false, fog: false })); glint.position.set(0.16, 1.45, -0.62); glint.visible = false; g.add(glint); // 开镜的反光
    const ring = new T.Mesh(tm != null ? r3.rgG : r3.shG, tm != null ? new T.MeshBasicMaterial({ color: ZJ_TC[tm], transparent: true, opacity: 0.85, side: T.DoubleSide, forceSinglePass: true, depthWrite: false }) : r3.shM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
    r3.scene.add(g); return { g, a, gun, glint, ring, tm, an: '', md: '', yw: null, rv: 0, pt: 0 };
  }
  function zjManOff(r3) { for (const id in r3.pl) { const o = r3.pl[id]; try { o.a.dispose(); o.glint.material.dispose(); if (o.tm != null) o.ring.material.dispose(); } catch {} } r3.pl = {}; }
  function zjHead(id, m) { const k = id + m, H = zj.hd; if (!H[k]) { H[k] = new Image(); chxImgSoon(id, 64, m, u => { if (H[k]) H[k].src = u; }); } const im = H[k].complete && H[k].naturalWidth ? H[k] : H[id] || null; if (im) H[id] = im; return im; }
  function zjMood(G, id, p, dead, el) { // 脸：中枪痛、开镜认真、打倒人得意、快没血怕
    const n = performance.now(); if (dead || p.kn) return 'ko'; if (n < (p.hT || 0)) return 'hurt'; if (n < (p.scT || 0)) return 'scared'; if (n < (p.smT || 0)) return 'smug'; if (el < 0) return (G.round || 1) > 1 && zjKey(G, id) === String(G.rw) ? 'happy' : 'ok'; if (p.scoped) return 'focus'; return (zj.hp[id] != null ? zj.hp[id] : ZJ.HP) <= 45 ? 'scared' : p.rev > 0 ? 'angry' : 'ok';
  }
  function zjAnim(G, id, p, dead, el) { // 动作
    const mv = p.mv > 0.1; if (dead) return 'ko'; if (p.kn) return mv ? 'crawl' : 'down'; if (el < 0) return (G.round || 1) > 1 && zjKey(G, id) === String(G.rw) ? 'dance' + (1 + chxHash(id) % 3) : chxHash(id) % 3 ? 'idle' : 'wave'; if (Math.abs(p.vy || 0) > 1 || (p.ty || 0) - (p.y || 0) > 0.12) return 'jump'; if (performance.now() < (p.hT || 0)) return 'hit';
    if (p.rl > 0 && !mv) return 'reload'; if (mv) return p.scoped || p.c ? 'walk' : 'run'; return p.scoped || p.rev > 0 ? 'aim' : 'idle';
  }
  function zj3Item(ty) { const T = THREE, r3 = zj.r3, tx = r3.itTex || (r3.itTex = {}); if (!tx[ty]) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = 'rgba(20,16,12,.85)'; x.beginPath(); x.arc(48, 48, 44, 0, 7); x.fill(); x.strokeStyle = '#d9b46a'; x.lineWidth = 5; x.stroke(); x.font = '50px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ZJ_IT[ty].e, 48, 52); tx[ty] = new T.CanvasTexture(c); tx[ty].colorSpace = T.SRGBColorSpace; } const sp = new T.Sprite(new T.SpriteMaterial({ map: tx[ty], depthWrite: false })); sp.scale.set(0.8, 0.8, 1); r3.scene.add(sp); return sp; }
  function zj3Draw(G, el, dt) {
    const r3 = zj.r3, T = r3.T, cv = r3.renderer.domElement, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return null;
    if (r3.W !== W || r3.H !== H) { r3.W = W; r3.H = H; r3.renderer.setSize(W, H, false); }
    const now = performance.now(), m = zj.me, alive = zjAlive(G, me.id), cam = r3.cam, asp = W / H, D2R = Math.PI / 180;
    const sc = !!(m.scoped && alive), Dc = Math.min(W, H) * 0.9; // 镜框直径
    cam.fov = sc ? 2 * Math.atan(Math.tan((m.sc ? ZJ.SCF2 : ZJ.SCF) * D2R / 2) * H / Dc) / D2R : zjVfov(W, H); cam.aspect = asp; cam.updateProjectionMatrix();
    const so = $('#zjScopeOv'); if (so && zj.sr !== Math.round(Dc / 2)) { zj.sr = Math.round(Dc / 2); so.style.setProperty('--sr', zj.sr + 'px'); }
    const tp = !!(zjSet.tp && alive && !sc && G.ph === 'play' && el >= 0); zj.camP = null; zj.camD = 0;
    if (alive && G.ph === 'play') { const [yw, pt] = zjAim(), bob = m.mv > 0.1 && !sc && !tp ? Math.sin(m.walk * 9) * 0.035 : 0, sk = zj.shake ? (Math.random() - 0.5) * zj.shake * 0.12 : 0; cam.position.set(m.x, zjEye(m) + bob + (el < 0 ? Math.min(40, -el * 10) : 0), m.z); cam.rotation.set(pt + sk + m.kick * (sc ? 0.012 : 0.05) - (el < 0 ? Math.min(1.1, -el * 0.3) : 0), yw + sk, 0); // 倒数时从天上掉下来
      if (tp) { const f = zjDir(yw, pt), rt = [Math.cos(yw), 0, -Math.sin(yw)], e = [m.x, zjEye(m) + 0.25, m.z], so = zjRayCover(e, rt, 0.55) - 0.15, pv = [e[0] + rt[0] * Math.max(0, so), e[1], e[2] + rt[2] * Math.max(0, so)], bk = [-f[0], -f[1], -f[2]], dd = Math.max(0.3, Math.min(ZJ.TP_D, zjRayCover(pv, bk, ZJ.TP_D + 0.3) - 0.3)); cam.position.set(pv[0] + bk[0] * dd, pv[1] + bk[1] * dd, pv[2] + bk[2] * dd); zj.camP = [cam.position.x, cam.position.y, cam.position.z]; zj.camD = dd; } } // 第三人称：镜头在肩膀后面；屋里碰到墙就拉近
    else if (G.ph === 'play' && el >= 0 && zjSpec(G) && zjOf(zj.sp)) { // 倒下了：站在别人后面看
      const p = zjOf(zj.sp), s = zj.spc || (zj.spc = { x: p.x, y: p.y || 0, z: p.z, yw: p.yaw || 0 }), k = Math.min(1, dt * 7); s.x += (p.x - s.x) * Math.min(1, dt * 12); s.z += (p.z - s.z) * Math.min(1, dt * 12); s.y += ((p.y || 0) - s.y) * k; { const q = (p.yaw || 0) - s.yw; s.yw += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 4); }
      const e = [s.x, s.y + 1.7, s.z], c = Math.cos(0.36), bk = [Math.sin(s.yw) * c, Math.sin(0.36), Math.cos(s.yw) * c], dd = Math.max(0.7, Math.min(cam.aspect > 1 ? 5.6 : 4.8, zjRayCover(e, bk, 5.9) - 0.3)); cam.position.set(e[0] + bk[0] * dd, e[1] + bk[1] * dd, e[2] + bk[2] * dd); cam.lookAt(s.x - Math.sin(s.yw) * 4, s.y + (cam.aspect > 1 ? 0.1 : 1.3), s.z - Math.cos(s.yw) * 4);
    }
    else { const z = zjZoneAt(G, Math.max(0, el)), R = Math.max(18, z.r * 0.6), a = now / 9000; cam.position.set(z.x + Math.sin(a) * R, 34 + z.r * 0.25, z.z + Math.cos(a) * R); cam.lookAt(z.x, 0, z.z); } // 倒下了：在圈里的天上绕着看
    r3.gun.visible = alive && !sc && !tp && !m.kn && G.ph === 'play'; r3.gun.position.z = -0.42 + m.kick * 0.09; r3.gun.position.y = -0.17 + (m.mv > 0.1 ? Math.abs(Math.sin(m.walk * 9)) * 0.014 : Math.sin(now / 700) * 0.003); r3.gun.scale.setScalar(cam.aspect < 1 ? 0.6 : 0.74); r3.gun.position.x = (cam.aspect < 1 ? 0.12 : 0.17) + (m.mv > 0.1 ? Math.sin(m.walk * 9) * 0.008 : 0); r3.gun.rotation.x = m.kick * 0.25 + (m.rl > 0 ? 0.5 : 0); r3.flash.visible = m.kick > 0.75;
    // 人
    const seen = new Set(); let mk = 0;
    const eyeM = [m.x, zjEye(m), m.z];
    for (const id of G.ids) {
      const mine = id === me.id; if (mine && (!tp || zj.camD < 1)) continue; /* 镜头被墙推到太近：不画自己 */ const p = zjOf(id); if (!p) continue; const dead = !zjAlive(G, id); if (mine && dead) continue;
      let o = r3.pl[id]; if (!o) { if (mk) continue; mk = 1; o = r3.pl[id] = zj3Man(id); } /* 一格做一个人，开始那一下不会停 */
      const foe = zjFoe(G, me.id, id), hide = !mine && !dead && alive && foe && ((p.c && !(p.rev > 0) && zjInGrass(p.x, p.z) && Math.hypot(p.x - m.x, p.z - m.z) > ZJ.GRASS_SEE) || (zj.smokes.length && Math.hypot(p.x - m.x, p.z - m.z) > 2.5 && zjSmokeHit(eyeM, [p.x, zjChest(p), p.z]))); // 蹲在草里 / 烟雾后面看不到
      o.g.visible = !hide; seen.add(id); if (hide) continue;
      const yw = mine ? m.yaw : p.yaw || 0, pt = clamp(mine ? m.pitch : p.pitch || 0, -1, 1), y0 = p.y || 0; if (mine || o.yw == null) o.yw = yw; else { const q = yw - o.yw; o.yw += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 16); } if (dead && o.yd == null) o.yd = o.yw; if (!dead) o.yd = null;
      const an = zjAnim(G, id, p, dead, el), md = zjMood(G, id, p, dead, el); o.pt = pt; o.g.position.set(p.x, y0, p.z); o.g.rotation.y = dead ? o.yd : o.yw; if ((p.rev || 0) > o.rv + 0.5 && an === 'aim') { o.a.set('shoot', { once: true, then: 'aim' }); o.an = 'aim'; } else if (o.an !== an) { o.an = an; o.a.set(an, an === 'ko' || an === 'hit' ? { once: true } : undefined); } o.rv = p.rev || 0; if (o.md !== md) { o.md = md; o.a.face(md); }
      o.a.aim(dead || p.kn ? 0 : pt); if (!mine) rcSee(o.a, o.g, cam, p.x, y0 + 1, p.z); o.a.tick(dt); o.gun.visible = !dead && !p.kn && el >= 0; const cr = p.c && !dead && !p.kn ? 0.68 : 1; o.sc = (o.sc || 1) + (cr - (o.sc || 1)) * Math.min(1, dt * 14); o.a.g.scale.set(2 - o.sc > 1.12 ? 1.12 : 2 - o.sc, o.sc, 1);
      o.glint.visible = !mine && foe && !!p.scoped && !dead; if (o.glint.visible) { const k = 0.6 + 0.35 * Math.sin(now / 90); o.glint.scale.set(k, k, 1); o.glint.position.y = p.c ? 0.98 : 1.45; }
      o.ring.visible = !dead; o.ring.position.y = 0.05 + (y0 > 0.05 ? zjGnd(p.x, p.z, y0) - y0 : 0); if (o.tm != null) o.ring.material.opacity = p.kn ? 0.5 + 0.4 * Math.sin(now / 160) : 0.85;
    }
    for (const [id, o] of Object.entries(r3.pl)) if (!seen.has(id)) o.g.visible = false;
    // 圈
    const z = zjZoneAt(G, Math.max(0, el)); r3.zw.position.x = z.x; r3.zw.position.z = z.z; r3.zw.scale.set(Math.max(0.1, z.r), 60, Math.max(0.1, z.r)); r3.zw.material.opacity = 0.38 + 0.06 * Math.sin(now / 400);
    r3.nr.visible = !!z.next; if (z.next) { r3.nr.position.set(z.next.x, 0.06, z.next.z); r3.nr.scale.set(Math.max(0.2, z.next.r), Math.max(0.2, z.next.r), 1); }
    // 弹道 + 打到的地方冒一下
    r3.trs.forEach((mm, i) => { const t = zj.tr[i]; mm.visible = !!t; if (!t) return; let o = t.o; if (t.mine) { const v = r3.v.set(0.2, -0.17, -1.1); cam.localToWorld(v); o = [v.x, v.y, v.z]; t.o2 = t.o2 || o; o = t.o2; } else { const d = [t.e[0] - o[0], t.e[2] - o[2]], L = Math.hypot(d[0], d[1]) || 1; o = [o[0] + d[0] / L * 0.7, o[1] - 0.25, o[2] + d[1] / L * 0.7]; } const dx = t.e[0] - o[0], dy = t.e[1] - o[1], dz = t.e[2] - o[2], len = Math.max(0.01, Math.hypot(dx, dy, dz)); mm.position.set(o[0], o[1], o[2]); mm.scale.set(t.mine ? 1 : 1.4, len, t.mine ? 1 : 1.4); mm.quaternion.setFromUnitVectors(r3.up, r3.dv.set(dx / len, dy / len, dz / len)); mm.material.opacity = Math.max(0, 0.95 * (1 - t.t / 0.45)); });
    r3.puffs.forEach((sp, i) => { const t = zj.tr[i]; sp.visible = !!t && t.t < 0.3; if (!sp.visible) return; sp.position.set(t.e[0], t.e[1], t.e[2]); const k = 0.4 + t.t * 3; sp.scale.set(k, k, 1); sp.material.opacity = 1 - t.t / 0.3; });
    // 手雷、烟雾、爆炸
    r3.nds.forEach((mm, i) => { const n = zj.nades[i]; mm.visible = !!n; if (n) { mm.position.set(n.p[0], n.p[1], n.p[2]); mm.material = r3.ndM[n.k] || r3.ndM.frag; } });
    let si = 0; for (const c of zj.smokes) for (let j = 0; j < 10 && si < r3.smk.length; j++, si++) { const sp = r3.smk[si], a = j * 2.39996 + c.x, rr = (j % 5) / 5 * c.r * 0.55, k = c.r * (0.95 + (j % 3) * 0.18); sp.visible = c.r > 0.2; sp.position.set(c.x + Math.cos(a) * rr, c.y - 0.6 + (j % 4) * 0.55, c.z + Math.sin(a) * rr); sp.scale.set(k, k * 0.85, 1); sp.material.opacity = Math.min(0.92, c.r / ZJ.SMOKE_R * 1.1); }
    for (; si < r3.smk.length; si++) r3.smk[si].visible = false;
    r3.bms.forEach((sp, i) => { const b = zj.boom[i]; sp.visible = !!b; if (b) { const k = 1.5 + b.t * 14; sp.position.set(b.x, b.y + b.t * 1.5, b.z); sp.scale.set(k, k, 1); sp.material.opacity = Math.max(0, 1 - b.t / 0.7); } });
    // 道具
    const live = new Set();
    { const k = zjDuck(G, Math.max(0, el)), q = Math.max(0, 1 - (now - (zj.dkT || -9e9)) / 900), bob = Math.sin(now / 700); r3.duck.position.set(k.x, -0.55 + bob * 0.18 + q * 1.6 * Math.abs(Math.sin(q * 9)), k.z); r3.duck.rotation.set(bob * 0.04, Math.PI - k.a + Math.PI + q * q * 12.566, Math.sin(now / 900) * 0.06); }
    { const it = zj.items.find(q => q.at), on = !!it && !zj.taken[it.i] && el >= it.at; r3.crate.visible = on; if (on) { const y = Math.max(0, (it.at + ZJ.DROPF - el) * 6); r3.crate.position.set(it.x, y, it.z); r3.crate.rotation.set(y ? Math.sin(now / 500) * 0.12 : 0, now / (y ? 1600 : 1e9), 0); r3.chute.visible = y > 0; } }
    for (const it of zj.items) { if (zj.taken[it.i] || it.at) continue; live.add(String(it.i)); let sp = r3.it[it.i]; if (!sp) sp = r3.it[it.i] = zj3Item(it.ty); sp.position.set(it.x, 0.7 + Math.sin(now / 300 + it.i) * 0.12, it.z); }
    for (const k of Object.keys(r3.it)) if (!live.has(k)) { r3.scene.remove(r3.it[k]); delete r3.it[k]; }
    for (const L of [r3.trs, r3.puffs, r3.nds, r3.smk, r3.bms]) for (const o of L) o.matrixAutoUpdate = o.visible; /* 没用到的子弹、烟雾不用算位置 */
    cam.updateMatrixWorld(); for (const id of seen) { const o = r3.pl[id], q = o.g.position, dn = o.an === 'ko' || o.an === 'down' || o.an === 'crawl'; o.a.g.visible = id === me.id || !(o.a.rcN > 40) || !rcOut(cam, q.x, q.y, q.z, dn ? 1.9 : 0.6, 2.1, -Math.sin(o.g.rotation.y) * 0.8, -Math.cos(o.g.rotation.y) * 0.8); } /* 站在我背后、画面外的人不画 */ rcSkyAt(r3.sky, cam, (cam.position.y + 0.5) / 780); r3.renderer.render(r3.scene, cam);
    const v = r3.v; return (x, y, zz) => { v.set(x, y, zz).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; };
  }
  GAMES.snipe = {
    icon: '🎯', name: '孤岛狙击', sub: '人手一把狙：吃鸡缩圈，或 ⚔️ 1 对 1 对狙', tags: ['动作', '对战'], color: '#8a6a34', min: 1, max: 8, chips: false, full: true, fresh: 3,
    get how() { return ZJ_HOW + zjPreHTML(); },
    defaults: { best: 3, fill: 6, mode: 'ffa', kind: 'br' }, teamOn: st => { const o = gopt(st, 'snipe'); return o.kind === 'duel' || o.mode === 'team'; },
    settings(V) {
      const o = gopt(V, 'snipe'), b = [1, 3, 5].includes(+o.best) ? +o.best : 3, f = [0, 4, 6, 8].includes(+o.fill) ? +o.fill : 6, tm = o.mode === 'team', du = o.kind === 'duel';
      const dbal = o.dbal !== 'off', foe = [1, 2, 3].includes(+o.foe) ? +o.foe : 1, bal = `<label>电脑补人</label><div class="seg"><button class="${dbal ? 'on' : ''}" data-opt="snipe:dbal:on">补到一样多</button><button class="${!dbal ? 'on' : ''}" data-opt="snipe:dbal:off">不补（可以 1 打 2）</button></div><label>对面没人时，电脑几个</label><div class="seg">${[1, 2, 3].map(n => `<button class="${foe === n ? 'on' : ''}" data-opt="snipe:foe:${n}">${n} 个</button>`).join('')}</div>`;
      const kind = `<label>模式</label><div class="seg"><button class="${!du ? 'on' : ''}" data-opt="snipe:kind:br">🏝️ 吃鸡</button><button class="${du ? 'on' : ''}" data-opt="snipe:kind:duel">⚔️ 对狙</button></div>`, mine = '<p class="hint">⚙️ 陀螺仪、按住开镜放手开枪、第一 / 第三人称：每个人在准备画面或游戏里 ⚙️ 自己选（默认都关、第一人称）。</p>';
      if (du) return `${kind}<p class="hint">两边对打，五局三胜。小地图、两边一模一样，不缩圈（拖太久才慢慢缩）。一个人就跟电脑 1 对 1；人多就照准备画面选的红蓝分队。</p>${bal}<p class="hint">${dbal ? '人少那边电脑补到一样多。' : '照大家选的队，不补电脑：2 个人可以打 1 个，也可以 1 个人打 2 个电脑。'}</p>${mine}`;
      return `${kind}<label>几局</label><div class="seg">${[1, 3, 5].map(n => `<button class="${b === n ? 'on' : ''}" data-opt="snipe:best:${n}">${n === 1 ? '一局定胜负' : `${n} 局 ${n === 3 ? 2 : 3} 胜`}</button>`).join('')}</div><label>电脑补到几个人</label><div class="seg">${[0, 4, 6, 8].map(n => `<button class="${f === n ? 'on' : ''}" data-opt="snipe:fill:${n}">${n ? n + ' 人' : '不补'}</button>`).join('')}</div><label>玩法</label><div class="seg"><button class="${!tm ? 'on' : ''}" data-opt="snipe:mode:ffa">👤 各打各的</button><button class="${tm ? 'on' : ''}" data-opt="snipe:mode:team">👥 红蓝组队</button></div>${tm ? bal : ''}<p class="hint">${tm ? '按「开始」后在准备画面选红队 / 蓝队；人不够电脑补到两边一样多。同队打不到。没血先倒地，队友可以救。' : '一个人也能玩：电脑在你的手机上跑，不用网络（飞机上也行）。'}</p>${mine}`;
    },
    start(st, ids) {
      ids = ids.slice(); const o = gopt(st, 'snipe'), fill = [0, 4, 6, 8].includes(+o.fill) ? +o.fill : 6, best = [1, 3, 5].includes(+o.best) ? +o.best : 3; let k = 0;
      const used = new Set(st.players.map(p => p.name)), bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); return id; }; // 名字不跟房间里原本的电脑撞
      let team = null, best0 = best; const kind = o.kind === 'duel' ? 'duel' : 'br', dbal = o.dbal !== 'off', foe = [1, 2, 3].includes(+o.foe) ? +o.foe : 1;
      const raw = list => { const pk = st.pickTeam || {}, T = [[], []], fr = []; list.forEach(id => (pk[id] === 0 || pk[id] === 1 ? T[pk[id]] : fr).push(id)); fr.forEach(id => T[T[0].length <= T[1].length ? 0 : 1].push(id)); if (!T[0].length) T.reverse(); return T; }; // 不补：照大家选的队，人数可以不一样
      if (kind === 'duel') { // ⚔️ 对狙：一个人 = 对一个电脑；两个人 = 1 对 1；更多人 = 红蓝两队（电脑补到一样多）
        const hum = ids.filter(id => !isBot(id)), rb = ids.filter(id => isBot(id)); let sides = null;
        if (hum.length >= 2 && !dbal) sides = raw(hum);
        else if (hum.length >= 2) { try { const r = lobbyTeams(st, hum); if (Array.isArray(r) && r.length >= 2 && r[0].concat(r[1]).length === hum.length && r[0].length && r[1].length) sides = [r[0].slice(), r[1].slice()]; } catch {} if (!sides) { const hs = shuffle(hum); sides = [hs.filter((_, i) => i % 2 === 0), hs.filter((_, i) => i % 2 === 1)]; } }
        else sides = [[hum[0] || ids[0]], []];
        if (!sides[1].length) for (let i = 0; i < foe; i++) sides[1].push(rb.shift() || bot()); // 对面没人：电脑 foe 个
        if (dbal) while (sides[0].length !== sides[1].length) (sides[0].length < sides[1].length ? sides[0] : sides[1]).push(rb.shift() || bot());
        ids = [...sides[0], ...sides[1]]; team = {}; sides[0].forEach(id => (team[id] = 0)); sides[1].forEach(id => (team[id] = 1)); best0 = 5;
      } else if (o.mode === 'team') {
        let sides = null;
        if (!dbal) { sides = raw(ids); if (!sides[1].length) for (let i = 0; i < foe; i++) sides[1].push(bot()); }
        else try { const r = lobbyTeams(st, ids); if (Array.isArray(r) && r.length >= 2 && r[0].concat(r[1]).length === ids.length) sides = [r[0].slice(), r[1].slice()]; } catch {}
        if (!sides) { const hs = shuffle(ids); sides = [hs.filter((_, i) => i % 2 === 0), hs.filter((_, i) => i % 2 === 1)]; }
        if (dbal) while ((sides[0].length < 2 || sides[1].length !== sides[0].length || sides[0].length + sides[1].length < fill) && sides[0].length + sides[1].length < 10) (sides[0].length <= sides[1].length ? sides[0] : sides[1]).push(bot()); // 电脑补到一样多
        ids = [...sides[0], ...sides[1]]; team = {}; sides[0].forEach(id => (team[id] = 0)); sides[1].forEach(id => (team[id] = 1));
      } else while (ids.length < Math.max(2, fill) && ids.length < 10) ids.push(bot());
      const seed = Math.floor(Math.random() * 1e9);
      return { ids, seed, mseed: Math.floor(Math.random() * 1e9), kind, best: best0, team, round: 1, dead: {}, wins: {}, rw: null, rws: [], ko: {}, bh: {}, pl: {}, rank: [], kn: {}, ph: 'play', t0: Date.now() };
    },
    view: st => st.g, stop: zjStop,
    onMsg(m) {
      if (!zj) return; const G = zjG(); if (!G) return;
      if (m.t === 'zjm' && m.id !== me.id && !zj.bots[m.id]) { const p = zj.pos[m.id] || (zj.pos[m.id] = { ...zjBody({ x: m.x, z: m.z, yaw: m.y }), tx: null }); zjNet(p, m); }
      if (m.t === 'zjf' && m.id !== me.id && !zj.bots[m.id]) { const p = zjOf(m.id); if (p) p.rev = ZJ.REV; if (m.o && m.e) { zjTracer(m.id, m.o, m.e, 0); if (Math.hypot(m.o[0] - zj.me.x, m.o[2] - zj.me.z) < 150) sfx.shoot(); } if (role === 'host') zjHostShot(G, m, false); }
      if (m.t === 'zjd' && role !== 'host') zjOnDmg(m);
      if (m.t === 'zjh' && role !== 'host' && m.hp) for (const [id, [hp, ar]] of Object.entries(m.hp)) { if (id === me.id && hp < (zj.hp[id] != null ? zj.hp[id] : ZJ.HP) && zjAlive(G, me.id)) { zj.fogHit = 0.4; sfx.tick(); } zj.hp[id] = hp; zj.ar[id] = ar; }
      if (m.t === 'zjp' && role === 'host') zjHostPick(G, m.id, m.i);
      if (m.t === 'zjpi' && role !== 'host') zjOnPick(m);
      if (m.t === 'zjg' && m.id !== me.id && !zj.bots[m.id]) { zj.nades.push({ id: m.id, k: m.k, nid: m.n, p: m.p.slice(), v: m.v.slice(), t: 0, acc: 0, fuse: m.k === 'frag' ? ZJ.FUSE : ZJ.SFUSE }); const p = zjOf(m.id); if (p && p.inv) p.inv[m.k] = Math.max(0, (p.inv[m.k] || 0) - 1); if (Math.hypot(m.p[0] - zj.me.x, m.p[2] - zj.me.z) < 60) sfx.flip(); }
      if (m.t === 'zjx' && role !== 'host') zjBoomFx(m);
      if (m.t === 'zjrv' && role === 'host') zjRevive(G, m.id, m.to);
      if (m.t === 'zjrvd' && role !== 'host') zjOnRev(m);
      if (m.t === 'zjk' && role === 'host') zjHostDuck(G, m.id);
      if (m.t === 'zjdk' && role !== 'host') zjOnDuck(m);
      if (m.t === 'zjc' && m.by !== me.id) zjChk(m.by, m.to);
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', W = k => (g.wins || {})[k] || 0;
      const tm = id => (g.team && g.team[id] != null ? `<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${ZJ_TC[g.team[id]]};margin-right:4px"></i>` : '');
      const head = g.kind === 'duel' ? (g.winT >= 0 ? `${esc(zjSide(g, g.winT))} 赢了` : '平手') : g.team ? (g.winT >= 0 ? `${ZJ_TN[g.winT]} 赢了` : '平手') : g.win ? esc(zjName(g.win)) + ' 赢了' : '平手';
      const end = done ? `<div class="endcard"><h3>🎯 ${head}</h3><p class="sub">${g.kind === 'duel' ? '⚔️ 对狙 · ' : ''}${g.best === 1 ? '一局定胜负' : `${g.best} 局 ${zjWin(g)} 胜`} · 打了 ${(g.rws || []).length} 局${g.team ? ` · 🔴 ${W('0')} : ${W('1')} 🔵` : ''}</p>${(g.rank || []).map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${tm(id)}${esc(pname(id))}${rcFunH(g, id)}</span><b>${g.team ? '' : `赢 ${W(id)} 局 · `}击倒 ${g.ko[id] || 0} <small>最远 ${Math.round((g.bh || {})[id] || 0)} 米</small></b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="zjAgain">再来一局</button><button class="btn" id="zjLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const pad = inG && !done ? `<div class="sn-look" id="zjLook"></div><div class="sn-pad" id="zjPad"><div class="sn-joy" id="zjJoy"><b id="zjKnob"></b></div><div class="sn-btns"><button class="sn-b cr" id="zjCrouch"><span>🧎</span><small>蹲</small></button><button class="sn-b rl" id="zjRel"><span>🔄</span><small>换弹</small></button><button class="sn-b fi" id="zjFire"><span>🔥</span><small>开枪</small></button><button class="sn-b jp" id="zjJump"><span>⤴️</span><small>跳</small></button><button class="sn-b nd no" id="zjNade"><span>💣</span><small>手雷</small></button><button class="sn-nsw" id="zjNadeSw">换</button><button class="sn-b sc" id="zjScope"><span>🔭</span><small>${zjSet.hold ? '按住开镜 放手打' : '开镜'}</small></button></div><button class="sn-ctr" id="zjCtr">🎯 回正</button></div><button class="sn-rv" id="zjRevive"><i></i><span>🩹 按住救人</span></button>` : '';
      const hud = `<div class="sn-scope" id="zjScopeOv"><i></i><b></b></div><div class="sn-xh"><i class="sn-dot"></i><b class="sn-hm" id="zjHm"></b></div><div class="sn-hud">${inG ? `<div class="sn-hp" id="zjHp"><div class="sn-hpl" id="zjHpL"><span>❤️</span><i><b id="zjHpB"></b></i><em id="zjHpT">100</em></div><div class="sn-hpl sn-arl"><span>🛡️</span><i><b id="zjArB" style="width:0"></b></i><em id="zjArT">0</em></div><div class="sn-ammo" id="zjAmmo"></div></div>` : ''}<div class="sn-mid" id="zjMid"><b id="zjAlive">${g.ids.length}</b><small id="zjAliveL">人还在</small><span id="zjZone"></span></div><canvas class="sn-map" id="zjMap"></canvas><div class="sn-feed" id="zjFeed"></div><div class="sn-warn" id="zjWarn"></div><div class="sn-aimw" id="zjAimW"></div><div class="sn-say" id="zjSay"></div><div class="sn-msg" id="zjMsg"></div>${inG && !done ? '<button class="sn-set" id="zjSet" aria-label="设定">⚙️</button>' : ''}</div>`;
      const sheet = inG && !done ? `<div class="sn-sheet" id="zjSheet"><div class="sn-sh"><h5>⚙️ 设定</h5><p>只存在这台手机，下次打开还在。</p>
<label class="sn-row"><span><b>✊ 按住开镜，放手开枪</b><small>关着：🔭 点一下开镜、再点关镜；🔥 开枪</small></span><input type="checkbox" class="sn-sw" id="zjOptHold"></label>
<label class="sn-row"><span><b>🌀 陀螺仪瞄准</b><small>转手机、抬手机就能瞄；手指拖也照样可以。回正：现在拿手机的方向当正前方</small><i class="sn-gy" id="zjGyMsg"></i></span><input type="checkbox" class="sn-sw" id="zjOptGyro"></label>
<label class="sn-row"><span><b>🎥 第三人称</b><small>看得到自己（镜头在肩膀后面）；开镜时自动变第一人称</small></span><input type="checkbox" class="sn-sw" id="zjOptTp"></label>
<div class="sn-row"><span><b>转手机的灵敏度</b><small id="zjSensT">1.0 倍</small></span><input type="range" id="zjOptSens" min="0.5" max="2" step="0.1" value="1"></div>
<div class="sn-bt2"><button class="btn" id="zjCtr2">🎯 回正</button><button class="btn gold" id="zjSetX">好了</button></div></div></div>` : '';
      return {
        html: `<div class="cv" id="zjCv">${hud}${pad}${done ? '' : `<div class="sn-gh" id="zjGh"><b></b><div>${inG ? '<button class="ck" id="zjGhC">🐔 丢尖叫鸡</button>' : ''}<button id="zjGhS">换人看 ▶</button></div></div>`}${sheet}${end}</div>`,
        bind() {
          const s = zjSetup(V), cv = $('#zjCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.msgH = null; s.feedDirty = 1;
          on('zjAgain', lobby.start); on('zjLobby', lobby.toLobby);
          const joy = $('#zjJoy');
          if (joy) { const mv = e => { const b = joy.getBoundingClientRect(), jr = b.width * 0.32, dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, jr / (d || 1)), kn = $('#zjKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.joy = d > 6 ? { x: dx / d * Math.min(1, d / jr), y: dy / d * Math.min(1, d / jr) } : null; };
            joy.onpointerdown = e => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch {} s.joyPid = e.pointerId; joy.classList.add('on'); mv(e); }; joy.onpointermove = e => { if (s.joyPid === e.pointerId) mv(e); }; }
          const look = (e, el) => { // 拖 = 转头（开镜时比较慢、比较准）
            if (!s.lk || s.lk.pid !== e.pointerId) return; const dx = e.clientX - s.lk.x, dy = e.clientY - s.lk.y; s.lk.x = e.clientX; s.lk.y = e.clientY;
            const m = s.me, W = el.clientWidth || 390, H = el.clientHeight || 700, sc = m.scoped && s.r3, D = Math.min(W, H) * 0.9;
            const k = sc ? ((m.sc ? ZJ.SCF2 : ZJ.SCF) * Math.PI / 180) / D * 1.1 : s.r3 ? zjHfov(W, H) / W * 1.15 : 0.006 * (m.scoped ? 0.5 : 1);
            m.yaw -= dx * k; if (s.r3) m.pitch = clamp(m.pitch - dy * k, -1.2, 1.2);
          };
          const lk = $('#zjLook'), cvEl = $('#zjCv');
          if (lk) { lk.onpointerdown = e => { e.preventDefault(); try { lk.setPointerCapture(e.pointerId); } catch {} s.lk = { pid: e.pointerId, x: e.clientX, y: e.clientY }; s.lookPid = e.pointerId; }; lk.onpointermove = e => look(e, cvEl); }
          const sb = $('#zjScope');
          if (sb) { sb.onpointerdown = e => { e.preventDefault(); if (!zjSet.hold) return void zjScope(!s.me.scoped, 'tap'); try { sb.setPointerCapture(e.pointerId); } catch {} s.lk = { pid: e.pointerId, x: e.clientX, y: e.clientY }; zjScope(true, e.pointerId); }; sb.onpointermove = e => { if (zjSet.hold) look(e, cvEl); }; } // 默认：点一下开 / 关镜；设定「按住开镜放手开枪」：按着拖也可以瞄，放手开枪
          // ⚙️ 设定
          const sh = $('#zjSheet'), open = v => { s.sheet = v; if (sh) sh.classList.toggle('on', !!v); if (v) zjSheetSync(); };
          const btn = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = e => { e.preventDefault(); sfx.tap(); f(); }; };
          btn('zjSet', () => open(true)); btn('zjSetX', () => open(false)); btn('zjCtr', zjRecenter); btn('zjCtr2', () => { zjRecenter(); fx.toast('回正了'); });
          if (sh) { sh.onclick = e => { if (e.target === sh) open(false); }; open(s.sheet);
            const oh = $('#zjOptHold'), og = $('#zjOptGyro'), os = $('#zjOptSens');
            oh.onchange = () => { zjSetSave({ hold: oh.checked }); if (s.me.scoped) zjScope(false); };
            og.onclick = async () => { if (!og.checked) { zjSetSave({ gyro: false }); zjGyroOff(); zjSheetSync(); return; } const ok = await zjGyroAsk(); if (!ok) { og.checked = false; return; } zjSetSave({ gyro: true }); zjGyroOn(); zjSheetSync(); };
            os.oninput = () => { zjSetSave({ sens: +os.value }); zjSheetSync(); }; const ot = $('#zjOptTp'); if (ot) ot.onchange = () => zjSetSave({ tp: ot.checked }); }
          const tap = (id, f) => { const b = $(id); if (b) b.onpointerdown = e => { e.preventDefault(); f(); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); }; };
          tap('#zjFire', () => zjFire()); tap('#zjRel', () => zjReload()); tap('#zjJump', () => (s.jq = 1)); tap('#zjNade', () => zjThrow());
          const nsw = $('#zjNadeSw'); if (nsw) nsw.onpointerdown = e => { e.preventDefault(); s.nk = s.nk === 'frag' ? 'smoke' : 'frag'; sfx.tap(); };
          const rvb = $('#zjRevive'); if (rvb) rvb.onpointerdown = e => { e.preventDefault(); const G2 = zjG(), to = G2 && zjNearKn(G2); if (!to) return; try { rvb.setPointerCapture(e.pointerId); } catch {} s.rv = { to, t: 0, pid: e.pointerId }; sfx.tap(); }; // 按住 4 秒
          tap('#zjGhC', () => zjThrowChk()); tap('#zjGhS', () => { sfx.tap(); zjSpNext(); });
          const cb = $('#zjCrouch'); if (cb) cb.onpointerdown = e => { e.preventDefault(); zjCrouch(); };
          if (done && fx.once('zjDone:' + g.seed)) { const won = g.team ? g.winT >= 0 && g.team[V.you] === g.winT : g.win === V.you; won ? (sfx.big(), fx.confetti()) : sfx.lose(); }
        },
      };
    },
  };
