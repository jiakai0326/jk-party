  // ═════════ 🏎️ 漂移小车（2026-12-22 加）═════════
  // 原创的 3D 派对赛车：1–8 个人 + 电脑，跑 3 圈，镜头跟在车后面。车自己会加油，你只管转弯。
  // 操作：◀ ▶ 转弯（或拖方向盘；⚙️ 可以开「🌀 倾斜手机转弯」，默认关）；按住 💨 甩尾、放手喷火加速；🎁 用道具。
  // 赛道 3 条（椰林海湾 / 灯笼夜街 / 熔岩矿坑）：加速带、跳台、会动的障碍、水坑、近路。
  // 道具 5 种：🌶️ 辣椒（冲一下）、🫧 泡泡盾（挡一次）、🧼 肥皂（丢在后面）、🐌 蜗牛（黏住最前面的对手）、📢 大喇叭（震旁边的人）。越后面越容易拿到好的。
  // 同步：每台手机只算自己的车（按下去马上动），每 80ms 送 'katm' 位置（POS_T，排队只留最新），别人的车照速度往前推、顺顺地追。
  //  · 被道具打中由「被打的人」自己的手机判定：'katu' 有人用道具、'kath' 我中了 / 挡住了、'katb' 礼物盒被拿了。
  //  · 电脑的车在房主手机上跑。跑完的时间 save 进 st.g.fin；房主结束整场（st.g.rank / pct）→ award。
  // 一个人玩（只有你 + 电脑）：完全不用网络（katLocal），飞机上也能玩。
  // 画面：three.js（cmLoad3()）；载不到 / 太卡（< 18 帧）→ 2D 俯视，照样能玩。
  // 前缀：JS / DOM id / 讯息 = kat，CSS = .kat-（kt 已经被别的游戏用了）。
  const KAT = { V: 27, ACC: 0.9, HW: 7, M: 4, TURN: 1.55, GRIP: 7, DGRIP: 3.4, SGRIP: 1.1, ROUGH: 0.55, PADT: 1.1, PADK: 1.38, CHILI: 1.7, CHILIK: 1.5, D1: 0.55, D2: 1.3, DB1: 0.7, DB2: 1.25,
    SPIN: 1.1, SAFE: 1.3, SNAIL: 3.5, SNAILK: 0.6, SHIELD: 9, HORN_R: 13, SOAP_T: 30, BOX_T: 2.5, CD: 4, SEND: 80, BSEND: 130, END_AFTER: 30, MAXT: 300, G: 22, JUMP: 9.2, CR: 1.2, ROCKT: 3, ROCKK: 1.55, DRAFT: 0.8, SLOW: 0.055, HFOV: 54, CATCH: 0.06 };
  const KAT_IT = { chili: { e: '🌶️', n: '辣椒' }, shield: { e: '🫧', n: '泡泡盾' }, soap: { e: '🧼', n: '肥皂' }, snail: { e: '🐌', n: '蜗牛' }, horn: { e: '📢', n: '大喇叭' }, rocket: { e: '🚀', n: '火箭' } }, KAT_IK = Object.keys(KAT_IT);
  const KAT_TC = ['#e5484d', '#4c7dff'], KAT_TN = ['🔴 红队', '🔵 蓝队'];
  const KAT_TH = {
    bay: { sky: 0x8fd3f0, fog: [150, 520], ground: '#dcc88f', sh: '#cdb87c', road: '#5d6068', line: '#f4f1e8', curb: ['#e5484d', '#f4f1e8'], wall: ['#f2efe6', '#2f9bd1'], dirt: '#b99a5b', river: '#3aa7d8', pud: '#58b9e6', hemi: [0xffffff, 0xcab98a, 1.05], sun: [0xfff1d0, 1.1], mov: '🦀', movN: '螃蟹' },
    night: { sky: 0x141231, fog: [70, 320], ground: '#1d1b2e', sh: '#2a2742', road: '#383b52', line: '#ffd76a', curb: ['#ffb53d', '#4a3470'], wall: ['#ff5d8f', '#3ad1c8'], dirt: '#4b4a66', river: '#2bd4c7', pud: '#0b0b12', hemi: [0xb9c4ff, 0x2a2440, 1.0], sun: [0xffc6ec, 0.7], mov: '🛢️', movN: '油桶' },
    lava: { sky: 0x2a1410, fog: [80, 340], ground: '#3a2a26', sh: '#4a3731', road: '#57504d', line: '#ffcf8a', curb: ['#ff8a2b', '#2a2220'], wall: ['#6b5a52', '#ff8a2b'], dirt: '#6a4f3d', river: '#ff6a1f', pud: '#ff7a1a', hemi: [0xffd9c2, 0x3a1c12, 0.95], sun: [0xffb078, 1.0], mov: '🪨', movN: '滚石' },
    my: { sky: 0x7fb0dc, fogc: 0xf0c49c, fog: [70, 300], ground: '#8fae5a', sh: '#c99a6c', road: '#6a6472', line: '#fff0cf', curb: ['#d8402e', '#fff4dc'], wall: ['#fff2d8', '#2f8f80'], dirt: '#a9764a', river: '#c98f58', pud: '#d79a5a', hemi: [0xdcdcff, 0xc49a78, 1.9], sun: [0xffcf90, 2.3], mov: '🍈', movN: '榴莲' },
    kl: { sky: 0x5c6cb4, fogc: 0xc79ab0, fog: [110, 420], ground: '#4f8a5c', sh: '#8f889e', road: '#565468', line: '#fff0cf', curb: ['#232c48', '#f2b632'], wall: ['#f4efe4', '#31457a'], dirt: '#b0705a', river: '#3f9fd0', pud: '#6fa8d8', hemi: [0xdcdcff, 0x9a88b0, 1.9], sun: [0xffcf90, 2.1], mov: '🛒', movN: '购物车' },
  };
  // 赛道：一圈控制点（顺着跑的方向），再照「一圈的几分之几」放东西。cuts = 近路（dirt：沙地 / 泥地，没喷火会慢；不是 dirt = 窄巷，一样快但很窄）
  const KAT_TR = [
    { n: '椰林海湾', e: '🏖️', th: 'bay', tip: '近路在沙地上：有 🌶️ 或喷火再冲进去',
      pts: [[-20, -54], [40, -48], [84, -32], [92, 8], [64, 40], [30, 12], [0, 50], [-40, 64], [-82, 42], [-92, 0], [-78, -42]],
      pads: [[0.06, -3], [0.62, 2.5]], jumps: [0.71], boxes: [0.16, 0.47, 0.82], mov: [[0.27, 4.6, 1.5], [0.9, 4.6, 1.9]], pud: [[0.335, -2.5, 2.5], [0.77, 3, 2.3]],
      cuts: [{ a: 0.355, b: 0.555, via: [[34, 47]], hw: 3.8, dirt: 1 }] },
    { n: '灯笼夜街', e: '🏮', th: 'night', tip: '近路是一条窄巷：对准了才冲',
      pts: [[0, -58], [60, -58], [92, -36], [92, 20], [66, 54], [10, 58], [-24, 36], [12, 6], [-16, -24], [-58, 6], [-92, -14], [-78, -50]],
      pads: [[0.04, 3], [0.3, -3]], jumps: [0.93], boxes: [0.13, 0.48, 0.76], mov: [[0.22, 4.6, 1.7], [0.69, 4.4, 2.1]], pud: [[0.355, 3.2, 2.4], [0.845, -2.5, 2.4]],
      cuts: [{ a: 0.4, b: 0.6, via: [[26, 34]], hw: 3, dirt: 0 }] },
    { n: '熔岩矿坑', e: '🌋', th: 'lava', tip: '近路前面有加速带：踩了直直冲过泥地',
      pts: [[-10, -60], [50, -58], [88, -30], [70, 8], [90, 44], [50, 66], [0, 50], [-40, 66], [-86, 46], [-70, 6], [-92, -30], [-60, -58]],
      pads: [[0.05, -3], [0.235, 3.6], [0.7, 0]], jumps: [0.47], boxes: [0.13, 0.36, 0.74], mov: [[0.155, 4.6, 1.6], [0.64, 4.6, 2], [0.88, 4.2, 2.3]], pud: [[0.56, -3, 2.6], [0.8, 2.5, 2.4]],
      cuts: [{ a: 0.262, b: 0.43, via: [[60, 38]], hw: 3.8, dirt: 1 }] },
    { n: '老街甘榜', e: '🇲🇾', th: 'my', tip: '近路是甘榜的黄泥路：有 🌶️ 或喷火再冲进去',
      pts: [[0, -60], [54, -58], [90, -38], [94, 2], [72, 36], [38, 22], [8, -6], [-22, 12], [-8, 50], [-42, 68], [-84, 50], [-94, 8], [-86, -38], [-52, -58]],
      pads: [[0.03, 3], [0.6, -2.5]], jumps: [0.735], boxes: [0.13, 0.46, 0.8], mov: [[0.215, 4.6, 1.6], [0.665, 4.6, 2]], pud: [[0.3, -2.8, 2.4], [0.86, 3, 2.3]],
      cuts: [{ a: 0.335, b: 0.545, via: [[24, 44]], hw: 3.8, dirt: 1 }] },
    { n: '吉隆坡 KLCC', e: '🌃', th: 'kl', tip: '近路是公园的小路：有 🌶️ 或喷火再冲进去',
      pts: [[-34, -60], [24, -60], [76, -58], [98, -34], [88, 0], [56, 16], [62, 48], [34, 68], [-6, 56], [-14, 22], [-44, 10], [-58, 36], [-88, 40], [-98, 6], [-86, -40]],
      pads: [[0.03, 3], [0.66, -2.5]], jumps: [0.845], boxes: [0.14, 0.47, 0.78], mov: [[0.225, 4.6, 1.6], [0.7, 4.6, 2]], pud: [[0.285, -2.8, 2.4], [0.935, 3, 2.3]],
      cuts: [{ a: 0.35, b: 0.625, via: [[20, 20]], hw: 3.8, dirt: 1 }] },
  ];
  let kat = null;
  // 每台手机自己的设定（不跟房间走）：转弯方式、倾斜手机转弯、倾斜灵敏度
  const KAT_SK = 'pg.kart.set', katSet = (() => { const d = { ctl: 'btn', tilt: false, sens: 1 }; try { return Object.assign(d, JSON.parse(localStorage.getItem(KAT_SK) || '{}')); } catch { return d; } })();
  function katSetSave(p) { Object.assign(katSet, p); try { localStorage.setItem(KAT_SK, JSON.stringify(katSet)); } catch {} }
  const katCtlName = () => (katSet.ctl === 'wheel' ? '🎡 拖方向盘' : '◀ ▶ 按钮') + (katSet.tilt ? ' + 🌀 倾斜手机' : '');
  POS_T.add('katm'); // 位置：排队只留最新
  (() => { const s = document.createElement('style'); s.textContent = `
#katCv{background:#0c1316}
#katCv>canvas.kat3d{z-index:0}
#katCv>canvas.kat2d{z-index:1;pointer-events:none}
.kat-hud{position:absolute;inset:0;z-index:4;pointer-events:none;font-variant-numeric:tabular-nums}
.kat-bx{background:rgba(18,29,65,.66);border:1px solid var(--hair2);border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.kat-pos{position:absolute;left:calc(8px + env(safe-area-inset-left));top:8px;min-width:58px;padding:3px 11px 6px;display:flex;align-items:baseline;gap:2px;color:var(--ink)}
.kat-pos b{font:900 40px/1 var(--fd);color:var(--gold2)}
.kat-pos small{font-size:13px;color:var(--mute);white-space:nowrap}
.kat-lap{position:absolute;left:50%;top:8px;transform:translateX(-50%);padding:5px 12px 6px;text-align:center;white-space:nowrap;line-height:1.15}
.kat-lap b{display:block;font:900 16px var(--fd);color:var(--gold2)}
.kat-lap span{font-size:12px;color:var(--ink)}
.kat-pos{align-items:center}
.kat-pos img{width:38px;height:38px;margin:-2px 0 -4px -6px;display:none}
.kat-pos img[src]{display:block}
.kat-pos img.bump{animation:katPop .3s ease-out}
.kat-lap.last{border-color:#ff8a4a;box-shadow:0 0 0 3px rgba(255,120,60,.25),0 6px 18px rgba(0,0,0,.35)}
.erow .fun{display:block;font-size:11.5px;line-height:1.35;font-weight:600;color:#ffe08a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:372px){.kat-pos img{display:none!important}}
#katCv canvas.kat-map{position:absolute;inset:auto;left:auto;right:calc(8px + env(safe-area-inset-right));top:8px;width:92px;height:92px;border-radius:14px;border:1px solid var(--hair2);box-shadow:0 6px 18px rgba(0,0,0,.4);background:rgba(18,29,65,.6)}
.kat-set{position:absolute;pointer-events:auto;right:calc(8px + env(safe-area-inset-right));top:108px;width:36px;height:36px;border-radius:50%;border:1px solid var(--hair2);background:rgba(18,29,65,.66);color:var(--ink);font-size:17px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.kat-feed{position:absolute;left:calc(8px + env(safe-area-inset-left));top:66px;width:210px;display:flex;flex-direction:column;align-items:flex-start;gap:3px}
.kat-feed div{max-width:100%;padding:2px 8px;border-radius:8px;background:rgba(18,29,65,.62);font-size:11px;line-height:15px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:rowin .25s both}
.kat-feed div b{color:var(--gold2);font-weight:800}.kat-feed div.me{box-shadow:inset 0 0 0 1px rgba(255,207,61,.55)}
.kat-warn{position:absolute;left:50%;top:33%;transform:translateX(-50%);padding:5px 14px;border-radius:99px;background:rgba(120,20,16,.8);border:1px solid rgba(255,140,120,.5);color:#ffe0da;font-size:13px;font-weight:800;white-space:nowrap;display:none}
.kat-warn.on{display:block;animation:katPulse .8s ease-in-out infinite}
@keyframes katPulse{50%{opacity:.55}}
.kat-msg{position:absolute;left:50%;top:17%;transform:translateX(-50%);width:min(300px,78%);padding:12px 14px;border-radius:16px;background:rgba(18,29,65,.72);border:1px solid var(--hair2);text-align:center;color:var(--ink);display:none;box-sizing:border-box}
.kat-msg.on{display:block}
.kat-msg h4{margin:0;font:900 46px/1 var(--fd);color:var(--gold2)}
.kat-msg h5{margin:0 0 4px;font:900 21px/1.2 var(--fd);color:var(--gold2)}
.kat-msg p{margin:5px 0 0;font-size:12px;line-height:1.45;color:var(--ink);opacity:.92}
.kat-msg p.m{color:var(--mute)}
.kat-msg.sm{width:auto;top:max(17%,138px);padding:7px 16px;border-radius:99px}.kat-msg.sm h5{margin:0;font-size:17px;white-space:nowrap}
#katCv::after{content:'';position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .3s}
#katCv.hurt::after{opacity:1;transition:none;box-shadow:inset 0 0 100px 30px rgba(220,40,30,.55)}
#katCv.slug::after{opacity:1;box-shadow:inset 0 0 90px 26px rgba(120,190,60,.5)}
.kat-pad{position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;justify-content:space-between;align-items:flex-end;padding:0 calc(12px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));pointer-events:none;user-select:none;-webkit-user-select:none}
.kat-pad>*{pointer-events:auto}
#katCv.fin .kat-pad{display:none}
.kat-steer{position:relative;display:flex;gap:10px}
.kat-b{position:relative;border-radius:50%;border:1px solid var(--hair2);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;line-height:1;touch-action:none;-webkit-tap-highlight-color:transparent;background:radial-gradient(circle at 40% 30%,rgba(41,63,121,.82),rgba(19,31,68,.86));box-shadow:0 6px 16px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08);overflow:hidden;padding:0}
.kat-b span{position:relative;z-index:1}
.kat-b small{position:relative;z-index:1;font-size:9px;font-weight:700;margin-top:3px;color:var(--mute);white-space:nowrap}
.kat-b.st{width:80px;height:80px;border-radius:26px;font-size:30px;color:var(--gold2)}
.kat-b.on{border-color:var(--gold2);background:radial-gradient(circle at 40% 30%,rgba(120,92,48,.9),rgba(31,48,95,.92));transform:scale(.95)}
.kat-wheel{position:relative;width:170px;height:92px;border-radius:26px;border:1px solid var(--hair2);background:radial-gradient(ellipse at 50% 40%,rgba(41,63,121,.5),rgba(19,31,68,.72));touch-action:none;box-sizing:border-box;overflow:hidden}
.kat-wheel::before{content:'◀　　拖　　▶';position:absolute;left:0;right:0;bottom:7px;text-align:center;font-size:10px;color:var(--mute)}
.kat-wheel b{position:absolute;left:50%;top:44%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:28px;background:radial-gradient(circle at 35% 30%,#ffe08a,#b88f45 70%,#5e4520);box-shadow:0 3px 10px rgba(0,0,0,.55);pointer-events:none}
.kat-wheel:not(.on) b{transition:transform .12s ease-out}
.kat-acts{position:relative;width:178px;height:178px;pointer-events:none}
.kat-acts .kat-b{position:absolute;pointer-events:auto}
.kat-b.dr{right:0;bottom:0;width:98px;height:98px;font-size:34px;border:1.5px solid var(--gold);box-shadow:0 0 0 4px rgba(255,207,61,.14),0 6px 18px rgba(0,0,0,.5)}
.kat-b.dr::after{content:'';position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--dc,rgba(120,200,255,.55)) calc(var(--cd,0) * 1turn),transparent 0);pointer-events:none}
.kat-b.dr.l1{--dc:rgba(255,170,60,.6)}.kat-b.dr.l2{--dc:rgba(255,80,160,.65)}
.kat-b.it{right:104px;bottom:102px;width:74px;height:74px;font-size:32px}
.kat-b.it.has{border-color:var(--gold2);box-shadow:0 0 0 4px rgba(255,207,61,.2),0 6px 18px rgba(0,0,0,.5);animation:katPop .3s ease-out}
.kat-b.it:not(.has) span{opacity:.35;filter:grayscale(1)}
@keyframes katPop{0%{transform:scale(1.25)}100%{transform:scale(1)}}
.kat-ctr{position:absolute;left:0;bottom:calc(100% + 10px);height:32px;padding:0 12px;border-radius:99px;border:1px solid var(--gold);background:rgba(18,29,65,.72);color:var(--gold2);font:800 12px inherit;white-space:nowrap;display:none}
#katCv.tilt .kat-ctr{display:block}
#katCv .endcard .erow b small{color:var(--mute);font-weight:400}
.kat-sheet{position:absolute;inset:0;z-index:9;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.55);padding:12px;box-sizing:border-box}
.kat-sheet.on{display:flex}
.kat-sh{width:min(350px,100%);max-height:100%;overflow:auto;box-sizing:border-box;padding:14px 16px 16px;border-radius:18px;background:var(--panel);border:1px solid var(--hair2);box-shadow:0 18px 40px rgba(0,0,0,.55)}
.kat-sh h5{margin:0 0 4px;font:900 18px var(--fd);color:var(--gold2)}.kat-sh>p{margin:0 0 6px;font-size:11px;color:var(--mute)}
.kat-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)}
.kat-row>span{flex:1;display:flex;flex-direction:column;gap:3px}.kat-row b{font-size:14px;color:var(--ink)}.kat-row small{font-size:11px;color:var(--mute);line-height:1.35}
.kat-sw{appearance:none;-webkit-appearance:none;width:46px;height:26px;border-radius:99px;background:rgba(255,255,255,.14);position:relative;flex:none;margin:0;cursor:pointer;transition:background .15s}
.kat-sw::after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#cfc8bb;transition:transform .15s}
.kat-sw:checked{background:var(--gold)}.kat-sw:checked::after{transform:translateX(20px);background:#fff}
.kat-row input[type=range]{width:118px;accent-color:var(--gold)}
.kat-two{display:flex;gap:6px;flex:none}
.kat-two button{font:inherit;font-size:13px;padding:8px 10px;border-radius:11px;border:1px solid var(--line);background:#111d40;color:var(--mute);white-space:nowrap}
.kat-two button.on{border-color:var(--gold);color:var(--gold2);background:#1b2b57;font-weight:700}
.kat-ty{font-size:11px;color:#ffb4a8;font-style:normal}.kat-ty:empty{display:none}
.kat-bt2{display:flex;gap:8px;margin-top:8px}.kat-bt2 .btn{flex:1;margin:0}
.kat-rdy{border:1px solid var(--line);border-radius:14px;padding:2px 12px;margin-top:10px}
.kat-rdy .kat-row:first-child{border-top:0}
@media (max-width:372px){
.kat-b.st{width:70px;height:70px}.kat-wheel{width:150px}
.kat-acts{width:160px;height:160px}.kat-b.dr{width:88px;height:88px}.kat-b.it{right:94px;bottom:92px;width:66px;height:66px}
}
@media (orientation:landscape) and (max-height:560px){
.kat-pos{padding:2px 10px 4px}.kat-pos b{font-size:32px}
#katCv canvas.kat-map{width:78px;height:78px}
.kat-set{top:8px;right:calc(94px + env(safe-area-inset-right));width:32px;height:32px;font-size:15px}
.kat-feed{top:54px;width:190px;max-height:56px;overflow:hidden}
.kat-msg,.kat-msg.sm{top:64px}.kat-msg{padding:9px 12px}.kat-msg h4{font-size:36px}.kat-msg h5{font-size:17px}
.kat-warn{top:auto;bottom:18px}
.kat-pad{padding:0 calc(14px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left))}
.kat-b.st{width:68px;height:68px;font-size:25px;border-radius:22px}.kat-wheel{width:156px;height:76px}
.kat-acts{width:150px;height:140px}
.kat-b.dr{width:80px;height:80px;font-size:27px}
.kat-b.it{right:88px;bottom:70px;width:60px;height:60px;font-size:25px}
.kat-b small{font-size:8px;margin-top:2px}
.kat-ctr{bottom:calc(100% + 6px)}
.kat-sh{width:min(520px,100%);padding:10px 16px 12px}.kat-sh>p{display:none}.kat-row{padding:6px 0}.kat-bt2{margin-top:6px}.kat-bt2 .btn{min-height:0;padding:9px}
}
`; document.head.appendChild(s); })();

  // 🏷️ 结束时每个人一个好笑的称号（漂移小车、布丁大闯关、孤岛狙击共用）：L = [[分数(id), 至少几分, 文字(id, 分数)]…]，排前面的先挑人；一个称号只给一个人，全部人都有
  function rcFun(ids, L, rest) { const out = {}; for (const [f, min, t] of L) { const q = ids.filter(id => !out[id]).map(id => [id, +f(id) || 0]).filter(x => x[1] >= min).sort((a, b) => b[1] - a[1])[0]; if (q) out[q[0]] = t(q[0], q[1]); } ids.forEach((id, i) => { if (!out[id]) out[id] = rest(id, i); }); return out; }
  function rcSee(a, par, cam, x, y, z) { // 镜头看不到的人（在后面、旁边很远）：整个人先拿下来，骨头不用算；快看到才放回去。开头 40 格一直放着，让手机先准备好
    a.rcN = (a.rcN || 0) + 1; const e = cam.matrixWorld.elements, dx = x - e[12], dy = y - e[13], dz = z - e[14], d = -(dx * e[8] + dy * e[9] + dz * e[10]), t = Math.tan(cam.fov * 0.00872665) * Math.hypot(1, cam.aspect) * 1.25, on = a.rcN < 40 || (d > -1.5 && Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - d * d)) < Math.max(0, d) * t + 2.5);
    if (on !== (a.g.parent === par)) { if (on) par.add(a.g); else a.g.removeFromParent(); } return on;
  }
  // 一个站着的人（圆筒：脚在 x y z、半径 w、高 h，fx fz = 手上的东西往前伸到哪里）是不是整个在画面外面。站在镜头背后的人用包住他的大球算会算进来，还会被当成大特写用最细的模型
  // 要在镜头摆好、cam.updateMatrixWorld() 以后、画以前那一刻叫：用的是这一格的镜头，转头多快都不会闪
  function rcOut(cam, x, y, z, w, h, fx = 0, fz = 0) {
    const V = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements; for (let i = 0; i < 5; i++) { /* 0 背后、1 右、2 左、3 上、4 下 */ const s = i & 1 ? -1 : 1, X = i === 1 || i === 2, k = !i ? 0 : s * P[X ? 0 : 5], q = -1 + (!i ? 0 : s * P[X ? 8 : 9]), r = X ? 0 : 1, A = V[r] * k + V[2] * q, B = V[r + 4] * k + V[6] * q, C = V[r + 8] * k + V[10] * q; if (A * x + B * y + C * z + V[r + 12] * k + V[14] * q + w * Math.sqrt(A * A + C * C) + Math.max(0, B * h) + Math.max(0, A * fx + C * fz) < 0) return true; } return false;
  }
  function rcSky(top, mid, low, m) { // 渐层的天：最后才画，只画没被东西挡住的地方（背景图是整个画面先涂一层，再被盖掉）。颜色照抄 #rrggbb；m = 中间那个颜色的高度 0–1
    const T = THREE, h = s => { const n = parseInt(s.slice(1), 16); return new T.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); }, o = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthWrite: false, uniforms: { a: { value: h(top) }, b: { value: h(mid) }, c: { value: h(low) }, m: { value: m }, k: { value: -1 } }, vertexShader: 'uniform float k;varying float y;void main(){float p=position.y>0.?1.:k;y=p*.5+.5;gl_Position=vec4(position.x,p,1.,1.);}', fragmentShader: 'uniform vec3 a,b,c;uniform float m;varying float y;void main(){gl_FragColor=vec4(y>m?mix(b,a,(y-m)/(1.-m)):mix(c,b,clamp(y/m*2.-1.,0.,1.)),1.);}' }));
    o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 9; return o;
  }
  function rcFlat(col, fog) { // 一大片单色加雾（海）：跟 MeshBasicMaterial 看起来一样，每个像素少算很多
    const T = THREE, h = s => { const n = parseInt(s.slice(1), 16), f = v => (v / 255) ** 2; return new T.Vector3(f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)); };
    return new T.ShaderMaterial({ uniforms: { a: { value: h(col) }, b: { value: h('#' + fog.color.getHexString()) }, r: { value: new T.Vector2(fog.near, fog.far) } }, vertexShader: 'varying float d;void main(){vec4 q=modelViewMatrix*vec4(position,1.);d=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 a,b;uniform vec2 r;varying float d;void main(){gl_FragColor=vec4(sqrt(mix(a,b,smoothstep(r.x,r.y,d))),1.);}' });
  }
  function rcSkyAt(o, cam, dip) { // 天只涂海平线以上那一块（镜头往下看就整张不画）。dip = 海的边看起来比水平低多少（高度 / 距离）。镜头不可以歪
    const e = cam.matrixWorld.elements, h = Math.hypot(e[8], e[10]) || 1e-6, f = h + dip * e[9], u = -(e[4] * e[8] + e[6] * e[10]) / h - dip * e[5], k = f > 0.02 ? u / f * cam.projectionMatrix.elements[5] - 0.04 : e[9] < 0 ? -1 : 2; o.visible = k < 1; o.material.uniforms.k.value = k < -1 ? -1 : k;
  }
  const rcTx = new Map(); function rcText(ctx, s, x, y, px, bold, fill, stroke) { // 有黑边的名字：第一次画成一张小图，之后每格只贴图（描边每格重画很花时间）。x = 中间，y = 字的底线
    const k = s + '|' + px + bold + fill; let o = rcTx.get(k);
    if (!o) { if (rcTx.size > 90) rcTx.clear(); const c = document.createElement('canvas'), q = c.getContext('2d'), f = `${bold} ${px}px sans-serif`, d = Math.min(2, window.devicePixelRatio || 1); q.font = f; const w = Math.ceil(q.measureText(s).width) + 8, h = px + 10; c.width = Math.ceil(w * d); c.height = Math.ceil(h * d); q.setTransform(d, 0, 0, d, 0, 0); q.font = f; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.lineJoin = 'round'; q.lineWidth = 3; q.strokeStyle = stroke; q.strokeText(s, w / 2, px + 3); q.fillStyle = fill; q.fillText(s, w / 2, px + 3); rcTx.set(k, (o = { c, w, h, a: px + 3 })); }
    ctx.drawImage(o.c, Math.round((x - o.w / 2) * 2) / 2, Math.round((y - o.a) * 2) / 2, o.w, o.h);
  }
  function rcMerge(L) { // [[几何, 颜色, x, y, z, sx, sy, sz, rx, ry, rz], …] → 一份几何（颜色写在顶点里），一次就画完。布丁帽、皇冠、枪用
    const T = THREE, m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(), v = new T.Vector3(), nm = new T.Matrix3(), P = [], N = [], C = [], I = [];
    for (const [g, col, x, y, z, sx, sy, sz, rx, ry, rz] of L) { m.compose(new T.Vector3(x || 0, y || 0, z || 0), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1)); nm.getNormalMatrix(m); c.set(col); const p = g.attributes.position, n = g.attributes.normal, b = P.length / 3;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i); g.dispose(); }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); o.setIndex(I); return o;
  }
  function rcIdx(g) { // 一样位置的点只留一个（平面上色、不用光的多面体用）：圆树 240 个点变 42 个，画出来一样
    const p = g.attributes.position, M = new Map(), P = [], I = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e4)).join(); let n = M.get(k); if (n == null) { M.set(k, (n = P.length / 3)); P.push(p.getX(i), p.getY(i), p.getZ(i)); } I.push(n); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(P, 3)); o.setIndex(I); g.dispose(); return o;
  }
  const rcFunH = (g, id) => (g.fun && typeof g.fun[id] === 'string' ? `<small class="fun">${esc(g.fun[id])}</small>` : '');
  // ── 小工具 ──
  const katG = () => S && S.phase === 'play' && S.game === 'kart' && S.g;
  const katEl = G => fx.t('katq:' + G.seed) / 1000 - KAT.CD + (kat ? kat.tOff || 0 : 0); // 这台手机第一次看到这一局 = 开始倒数（tOff：测试用，快转）
  const katLocal = G => { G = G || katG(); return !!G && role === 'host' && G.ids.includes(me.id) && G.ids.every(id => id === me.id || isBot(id)) && S.players.every(p => p.id === me.id || p.bot || isBot(p.id)); }; // 房间里只有我 + 电脑：不用网络
  function katSave(fn) { // 一个人玩：直接改自己手机的状态（不碰服务器）；有别人：照常 save
    if (!katLocal()) return save(fn);
    const next = JSON.parse(JSON.stringify(S)); if (fn(next) === false) return Promise.resolve(false);
    S = next; render(); return Promise.resolve(true);
  }
  const katSend = m => { if (!katLocal()) bcast(m); };
  function katNow(m) { if (katLocal()) return; bcast(m); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 用道具 / 中招：不排队，马上送
  const katAd = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }; // 角度 a − b，折到 ±180 度
  const katWrap = (d, N) => { d %= N; if (d > N / 2) d -= N; if (d < -N / 2) d += N; return d; };
  const katOf = id => (!kat ? null : id === me.id && kat.me ? kat.me : kat.bots[id] || kat.pos[id] || null);
  const katFoe = (G, a, b) => a !== b && !(G.team && G.team[a] != null && G.team[a] === G.team[b]);
  const katName = id => (id === me.id ? '你' : pname(id));
  const katNm = id => { const n = katName(id); return esc(n.length > 7 ? n.slice(0, 6) + '…' : n); };
  const katSay = (h, ms, lv) => { const now = performance.now(), n = kat.note; if (n && n.t > now && (n.lv || 0) > (lv || 0)) return; kat.note = { h, t: now + (ms || 1400), lv: lv || 0 }; }; // 画面中间那一句（lv 大的先）
  const katTime = ms => { ms = Math.max(0, Math.round(ms)); const m = Math.floor(ms / 60000), s = (ms % 60000) / 1000; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
  const katNum = (v, d) => +(+v).toFixed(d);
  const katVfov = (W, H) => clamp(2 * Math.atan(Math.tan(KAT.HFOV * Math.PI / 360) / (W / H)) * 180 / Math.PI, 52, 86);
  const katLand = (W, H) => W > H * 1.25 && H < 560;
  const katRR = (ctx, x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }; // 旧手机没有 roundRect

  // ── 赛道：控制点 → 平滑的一圈（每 2 米一个点），再把加速带 / 跳台 / 礼物盒 / 障碍 / 近路放上去 ──
  function katSpline(pts, closed, ds) {
    const n = pts.length, fine = [], P = i => (closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]), segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      for (let k = 0; k < 20; k++) {
        const t = k / 20, t2 = t * t, t3 = t2 * t, f = d => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3);
        fine.push([f(0), f(1)]);
      }
    }
    if (!closed) fine.push(pts[n - 1].slice());
    const m = fine.length, cum = [0], last = closed ? m : m - 1;
    for (let i = 1; i <= last; i++) { const a = fine[i - 1], b = fine[i % m]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const L = cum[last], N = Math.max(4, Math.round(L / ds)), step = closed ? L / N : L / (N - 1), px = [], pz = []; let j = 0;
    for (let i = 0; i < N; i++) { const d = Math.min(L, i * step); while (j < last - 1 && cum[j + 1] < d) j++; const a = fine[j % m], b = fine[(j + 1) % m], t = (d - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]); px.push(a[0] + (b[0] - a[0]) * t); pz.push(a[1] + (b[1] - a[1]) * t); }
    const tx = [], tz = [], nx = [], nz = [];
    for (let i = 0; i < N; i++) { const a = closed ? (i + N - 1) % N : Math.max(0, i - 1), b = closed ? (i + 1) % N : Math.min(N - 1, i + 1); let dx = px[b] - px[a], dz = pz[b] - pz[a]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; tx.push(dx); tz.push(dz); nx.push(-dz); nz.push(dx); } // n = 开车的人的右手边
    return { N, px, pz, tx, tz, nx, nz, ds: step, len: L };
  }
  const katTrk = {};
  function katTrack(ti) {
    if (katTrk[ti]) return katTrk[ti];
    const d = KAT_TR[ti], T = katSpline(d.pts, true, 2), N = T.N, idx = f => ((Math.round(f * N) % N) + N) % N, at = (i, lat) => [T.px[i] + T.nx[i] * lat, T.pz[i] + T.nz[i] * lat];
    Object.assign(T, { ti, n: d.n, e: d.e, th: d.th, hw: KAT.HW, lim: KAT.HW + KAT.M });
    T.pads = d.pads.map(([f, lat]) => { const i = idx(f), [x, z] = at(i, lat); return { i, lat, x, z, w: 2.4 }; });
    T.jumps = d.jumps.map(f => ({ i: idx(f) }));
    T.boxes = d.boxes.flatMap(f => { const i = idx(f); return [-4.2, 0, 4.2].map(lat => { const [x, z] = at(i, lat); return { i, lat, x, z }; }); });
    T.mov = d.mov.map(([f, amp, sp], k) => ({ i: idx(f), amp, sp, ph: k * 2.1, r: 1.3 }));
    T.pud = d.pud.map(([f, lat, r]) => { const i = idx(f), [x, z] = at(i, lat); return { i, lat, x, z, r }; });
    T.cuts = d.cuts.map(q => { const a = idx(q.a), b = idx(q.b), s = katSpline([[T.px[a], T.pz[a]], ...q.via, [T.px[b], T.pz[b]]], false, 2); return Object.assign(s, { a, b, hw: q.hw, dirt: q.dirt ? 1 : 0 }); });
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < N; i++) { x0 = Math.min(x0, T.px[i]); x1 = Math.max(x1, T.px[i]); z0 = Math.min(z0, T.pz[i]); z1 = Math.max(z1, T.pz[i]); }
    T.box = [x0 - 14, z0 - 14, x1 + 14, z1 + 14];
    return (katTrk[ti] = T);
  }
  const katMovAt = (T, m, el) => { const lat = Math.sin(el * m.sp + m.ph) * m.amp; return [T.px[m.i] + T.nx[m.i] * lat, T.pz[m.i] + T.nz[m.i] * lat, lat]; };
  function katNear(T, x, z, i0, back, fwd) { let best = 1e18, bi = i0; for (let k = -back; k <= fwd; k++) { const i = (((i0 + k) % T.N) + T.N) % T.N, dx = x - T.px[i], dz = z - T.pz[i], d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } } return bi; }
  const katDist = (T, x, z) => { let best = 1e18; for (let i = 0; i < T.N; i++) { const dx = x - T.px[i], dz = z - T.pz[i], d = dx * dx + dz * dz; if (d < best) best = d; } return Math.sqrt(best); };
  function katCutNear(q, x, z) { let best = 1e18, bj = 0; for (let j = 0; j < q.N; j++) { const dx = x - q.px[j], dz = z - q.pz[j], d = dx * dx + dz * dz; if (d < best) { best = d; bj = j; } } return [bj, Math.sqrt(best)]; }
  // ── 车 ──
  function katGrid(T, k) { const row = Math.floor(k / 2), i = (((T.N - 4 - row * 3) % T.N) + T.N) % T.N, lat = k % 2 ? 2.7 : -2.7; return { i, lat, x: T.px[i] + T.nx[i] * lat, z: T.pz[i] + T.nz[i] * lat, h: Math.atan2(T.tx[i], T.tz[i]), tot: -(4 + row * 3) }; }
  function katCar(id, T, k) {
    const g = katGrid(T, k);
    return { id, x: g.x, z: g.z, h: g.h, va: g.h, v: 0, y: 0, vy: 0, st: 0, dr: 0, dd: 0, dc: 0, bo: 0, bk: 1, sp: 0, inv: 0, sn: 0, sh: 0, sl: 0, it: null, itR: 0, i: g.i, pr: g.i, lat: g.lat, tot: g.tot, cut: -1, cj: 0, sur: 0, ww: 0, fin: 0, k: 1, bump: 0, rt: 0, cb: 0, dw: 0, slot: k, spA: 0, stuck: 0, lapN: 0 };
  }
  function katPut(c, i, lat, v) { // 把车摆到赛道第 i 个点（离中线 lat 米）、车头朝前；跑了多远跟着算
    const T = kat.T; i = ((Math.round(i) % T.N) + T.N) % T.N; lat = lat || 0;
    c.tot += katWrap(i - c.pr, T.N); c.pr = i;
    Object.assign(c, { x: T.px[i] + T.nx[i] * lat, z: T.pz[i] + T.nz[i] * lat, h: Math.atan2(T.tx[i], T.tz[i]), v: v == null ? 7 : v, y: 0, vy: 0, cut: -1, lat, ww: 0, dr: 0, dc: 0, stuck: 0, i }); c.va = c.h;
  }
  function katReset(c) { const T = kat.T; katPut(c, c.cut >= 0 ? T.cuts[c.cut].a : c.i, 0, 7); }
  function katBoost(c, t, k) { const fresh = c.bo < t * 0.5; if (c.bo <= 0.15 || k >= c.bk) c.bk = k; c.bo = Math.max(c.bo, t); if (fresh && t > 0.5 && c === (kat && kat.me)) { sfx.whoosh(); fx.vib(15); } }
  function katWall(c, nx, nz, dt) { // 撞护栏：沿着护栏滑，速度一直掉
    let vx = Math.sin(c.va), vz = Math.cos(c.va); const out = vx * nx + vz * nz;
    if (out > 0) { vx -= nx * out * 1.25; vz -= nz * out * 1.25; c.va = Math.atan2(vx, vz); c.h += katAd(c.va, c.h) * Math.min(1, dt * 6); if (out > 0.3 && c.bump <= 0) { c.bump = 0.5; c.v *= 0.8; if (c === kat.me) { sfx.hit(); fx.vib(30); kat.shake = 0.25; } } }
    c.v -= c.v * Math.min(1, 1.6 * dt);
  }
  function katLocate(c, dt) { // 车在赛道的哪里：第几个点、离中线多远、什么路面；出界就推回来；顺便算跑了多远
    const T = kat.T, N = T.N;
    let i = katNear(T, c.x, c.z, c.i, 8, 14), dx = c.x - T.px[i], dz = c.z - T.pz[i], lat = dx * T.nx[i] + dz * T.nz[i], al = dx * T.tx[i] + dz * T.tz[i], sur = Math.abs(lat) <= T.hw ? 0 : 1, prog = i + al / T.ds;
    if (c.cut >= 0) {
      const q = T.cuts[c.cut], [j, d] = katCutNear(q, c.x, c.z);
      let mi = katNear(T, c.x, c.z, q.b, 12, 12), mj = katNear(T, c.x, c.z, q.a, 12, 12);
      const latOf = k => (c.x - T.px[k]) * T.nx[k] + (c.z - T.pz[k]) * T.nz[k], dOf = k => Math.hypot(c.x - T.px[k], c.z - T.pz[k]);
      if (dOf(mj) < dOf(mi)) mi = mj; const ml = latOf(mi), md = dOf(mi);
      if (md <= T.hw + 0.5 && Math.abs(ml) <= T.hw) { c.cut = -1; i = mi; lat = ml; sur = 0; prog = i + ((c.x - T.px[i]) * T.tx[i] + (c.z - T.pz[i]) * T.tz[i]) / T.ds; } // 回到大路
      else if (d <= q.hw + 1) { c.cj = j; sur = q.dirt ? 2 : 0; lat = 0; prog = q.a + (q.b - q.a) * (j / (q.N - 1)); i = Math.round(prog) % N; }
      else if (md <= T.lim) { c.cut = -1; i = mi; lat = ml; sur = 1; prog = i; }
      else { const k = (q.hw + 1) / d, ox = c.x - q.px[j], oz = c.z - q.pz[j]; c.x = q.px[j] + ox * k; c.z = q.pz[j] + oz * k; katWall(c, ox / d, oz / d, dt); c.cj = j; sur = q.dirt ? 2 : 0; lat = 0; prog = q.a + (q.b - q.a) * (j / (q.N - 1)); i = Math.round(prog) % N; }
    } else if (Math.abs(lat) > T.hw) {
      let into = -1;
      T.cuts.forEach((q, k) => { if (into < 0 && katCutNear(q, c.x, c.z)[1] <= q.hw + 0.6) into = k; });
      if (into >= 0) { const q = T.cuts[into], [j] = katCutNear(q, c.x, c.z); c.cut = into; c.cj = j; sur = q.dirt ? 2 : 0; prog = q.a + (q.b - q.a) * (j / (q.N - 1)); i = Math.round(prog) % N; lat = 0; }
      else if (Math.abs(lat) > T.lim) { const sg = Math.sign(lat), l2 = sg * T.lim; c.x = T.px[i] + T.nx[i] * l2 + T.tx[i] * al; c.z = T.pz[i] + T.nz[i] * l2 + T.tz[i] * al; lat = l2; katWall(c, T.nx[i] * sg, T.nz[i] * sg, dt); }
    }
    c.tot += katWrap(prog - c.pr, N); c.pr = ((prog % N) + N) % N; c.i = i; c.lat = lat; c.sur = sur;
    if (c.cut < 0 && c.v > 5 && Math.sin(c.va) * T.tx[i] + Math.cos(c.va) * T.tz[i] < -0.3) c.ww += dt; else c.ww = 0; // 方向反了
  }
  function katStep(c, inp, dt, el, mine) { // 一台车走一格（自己的车 / 房主手机上的电脑车 用同一套）
    const T = kat.T;
    for (const k of ['bo', 'sp', 'inv', 'sn', 'sh', 'sl', 'bump', 'rt']) c[k] = Math.max(0, c[k] - dt);
    const s = c.sp > 0 ? 0 : clamp(inp.s, -1, 1), air = c.y > 0.01; c.st += (s - c.st) * Math.min(1, dt * 10);
    let top = KAT.V * (c.k || 1) * (c.sn > 0 ? KAT.SNAILK : 1);
    if (c.bo > 0) top *= c.bk; else if (c.sur && !air) top *= KAT.ROUGH;
    if (c.sp > 0) top *= 0.25;
    // 甩尾：按住 + 有在转弯 → 车屁股甩出去、转得更急；放手 → 喷火
    if (inp.d && !c.dr && !air && c.sp <= 0 && c.v > KAT.V * 0.45 && Math.abs(c.st) > 0.25) { c.dr = 1; c.dd = Math.sign(c.st); c.dc = 0; }
    if (c.dr) {
      if (!inp.d || c.sp > 0 || c.v < KAT.V * 0.3) { if (c.sp <= 0 && c.dc >= KAT.D1) { const big = c.dc >= KAT.D2; c.cb = big ? (c.cb || 0) + 1 : 0; katBoost(c, big ? KAT.DB2 + Math.min(3, c.cb - 1) * 0.12 : KAT.DB1, big ? 1.42 : 1.3); if (mine) { katSay(big ? (c.cb > 1 ? `🔥 大喷 ×${c.cb}！` : '🔥 大喷！') : '💨 喷！', 700); if (c.cb > 2) sfx.big(); } } c.dr = 0; c.dc = 0; }
      else { const was = c.dc; c.dc += dt * (c.st * c.dd > 0.15 ? 1 : 0.4); if (mine && ((was < KAT.D1 && c.dc >= KAT.D1) || (was < KAT.D2 && c.dc >= KAT.D2))) { sfx.chip(); fx.vib(12); } }
    }
    const vk = Math.min(1, c.v / 9);
    if (air) c.h -= c.st * KAT.TURN * 0.3 * dt;
    else if (c.dr) c.h -= c.dd * (0.85 + 0.75 * c.st * c.dd) * KAT.TURN * vk * dt;
    else c.h -= c.st * KAT.TURN * vk * dt;
    const grip = air ? 0 : c.sl > 0 ? KAT.SGRIP : c.dr ? KAT.DGRIP : KAT.GRIP;
    c.va += katAd(c.h, c.va) * Math.min(1, grip * dt);
    c.v += (top - c.v) * Math.min(1, (c.v < top ? (c.bo > 0 ? 3.2 : KAT.ACC) : 1.7) * dt);
    c.x += Math.sin(c.va) * c.v * dt; c.z += Math.cos(c.va) * c.v * dt;
    if (air || c.vy) { c.vy -= KAT.G * dt; c.y += c.vy * dt; if (c.y <= 0) { c.y = 0; c.vy = 0; katBoost(c, 0.45, 1.25); if (mine) { sfx.drum(); kat.shake = 0.2; } } }
    katLocate(c, dt);
    if (c.itR > 0) { c.itR -= dt; if (c.itR <= 0) { c.itR = 0; c.it = katRoll(c); if (mine) { sfx.ok(); fx.vib(15); } } }
    if (c.sp > 0) c.spA += dt * 13; else c.spA = 0;
    if (!c.fin) katTouch(c, el, mine);
    const lapN = Math.floor(c.tot / T.N);
    if (lapN > c.lapN && !c.fin && !kat.over) { c.lapN = lapN; if (lapN >= kat.laps) { c.fin = Math.max(1, Math.round(el * 1000)); c.it = null; c.itR = 0; c.sh = 0; c.sn = 0; if (mine) katMyFinish(c); } else if (mine && lapN > 0) { katSay(lapN === kat.laps - 1 ? '🔥 最后一圈！' : `第 ${lapN + 1} 圈`, 1500, 3); lapN === kat.laps - 1 ? sfx.big() : sfx.ok(); } }
    if (c.v < 3.5 && el > 1.5 && c.sp <= 0) c.stuck += dt; else c.stuck = 0;
  }
  function katTouch(c, el, mine) { // 这台车碰到什么（加速带、跳台、水坑、会动的障碍、礼物盒、肥皂）——每台手机只判自己管的车
    const T = kat.T, N = T.N, low = c.y < 0.7, now = performance.now();
    if (c.cut < 0 && low) {
      for (const p of T.pads) if (Math.abs(katWrap(c.pr - p.i, N)) <= 1.6 && Math.abs(c.lat - p.lat) < p.w + 0.6) katBoost(c, KAT.PADT, KAT.PADK);
      if (c.y <= 0.01) for (const j of T.jumps) { // 跳台：够快就飞过去；太慢掉进后面的小河 / 岩浆（慢）
        const d = katWrap(c.pr - j.i, N);
        if (d >= -1.2 && d < 1 && c.v > 11 && c.ww <= 0) { c.vy = KAT.JUMP * (0.75 + 0.25 * Math.min(1.2, c.v / KAT.V)); c.y = 0.02; if (mine) sfx.rope(); }
        else if (d >= 2 && d <= 7.5) { c.sur = 1; if (mine && c.bump <= 0) { c.bump = 0.6; sfx.tap(); } }
      }
    }
    if (low) {
      for (const p of T.pud) if (Math.hypot(c.x - p.x, c.z - p.z) < p.r + 0.4) { if (mine && c.sl <= 0) sfx.tap(); c.sl = 0.55; if (T.th === 'lava') c.v *= 0.985; }
      for (const m of T.mov) { const [mx, mz] = katMovAt(T, m, el); if (!katScared(m, el) && Math.hypot(c.x - mx, c.z - mz) < m.r + KAT.CR) katHit(c, 'mov'); }
      if (!c.it && c.itR <= 0) T.boxes.forEach((b, bi) => { if ((kat.boxT[bi] || 0) <= now && !c.it && c.itR <= 0 && Math.hypot(c.x - b.x, c.z - b.z) < 2.1) { kat.boxT[bi] = now + KAT.BOX_T * 1000; c.itR = 0.9; katSend({ t: 'katb', i: bi }); if (mine) sfx.dice(); } });
      for (const s of kat.soaps) if (!s.dead && (s.by !== c.id || s.t > 1.2) && Math.hypot(c.x - s.x, c.z - s.z) < 1.7 && c.inv <= 0) { const G = katG(); if (G && s.by !== c.id && !katFoe(G, s.by, c.id)) continue; s.dead = 1; katHit(c, 'soap', s.by, s.n); }
    }
  }
  const katScared = (m, el) => { const t = el - ((kat && kat.scare && kat.scare[kat.T.mov.indexOf(m)]) || -99); return t >= 0 && t < 3.2 ? t : 0; }; // 🥚 对着螃蟹 / 滚石按大喇叭：吓到飞起来，3 秒后才掉回来
  function katRoll(c) { // 抽道具：越后面越容易拿辣椒 / 蜗牛，前面多半是肥皂 / 泡泡盾
    const n = kat.rk.length, rk = Math.max(0, kat.rk.indexOf(c.id)), f = n > 1 ? rk / (n - 1) : 0.5;
    const ld = katOf(kat.rk[0]), gap = ld ? ld.tot - c.tot : 0, w = { chili: 10 + 40 * f, shield: 30 - 18 * f, soap: 34 - 28 * f, horn: 14, snail: rk === 0 ? 0 : 6 + 26 * f, rocket: f > 0.5 && gap > 9 ? (isBot(c.id) ? 10 : 34) * f + Math.min(20, gap * 0.3) : 0 }; // 🚀 火箭：落后很多才抽得到
   
    if (kat.force) return kat.force;
    let r = Math.random() * KAT_IK.reduce((a, k) => a + w[k], 0); for (const k of KAT_IK) { r -= w[k]; if (r <= 0) return k; } return 'chili';
  }
  const katMine = () => { const out = []; if (kat.me) out.push(kat.me); if (role === 'host') out.push(...Object.values(kat.bots)); return out; }; // 这台手机负责算的车
  function katHit(c, k, by, n) { // 被打中（只有负责这台车的手机会叫）：有泡泡盾就挡掉；不然打转 / 被蜗牛黏住
    if (c.fin || c.inv > 0) return false; const mine = c === kat.me;
    if (c.sh > 0) { c.sh = 0; c.inv = 0.6; katEv({ t: 'kath', id: c.id, k: 'blk', n }); if (mine) { sfx.pop(); fx.vib(15); } return false; }
    if (k === 'snail') { c.sn = KAT.SNAIL; c.inv = 0.3; } else { c.sp = KAT.SPIN; c.inv = KAT.SPIN + KAT.SAFE; c.dr = 0; c.dc = 0; c.bo = 0; c.cb = 0; }
    katEv({ t: 'kath', id: c.id, k, by, n });
    if (mine) { k === 'snail' ? sfx.fart(0.7) : sfx.die(); fx.vib(k === 'snail' ? 40 : 120); kat.shake = 0.45; kat.hurt = k === 'snail' ? 0 : 0.35; }
    return true;
  }
  function katEv(m) { katFeed(m); katSaw(m); katNow(m); }
  const katS = id => kat.st[id] || (kat.st[id] = { hit: 0, by: 0, mov: 0, own: 0, dr: 0, lead: 0, low: 0, blk: 0 });
  function katSaw(m) { // 每台手机都记：谁整了谁几次（结束的称号用）+ 有人整我 = 我的仇人
    const s = katS(m.id), n = performance.now(); if (m.k === 'blk') { s.blk++; return; } if (m.k === 'mov') s.mov++; else if (m.by === m.id) s.own++; else { s.hit++; if (m.by) katS(m.by).by++; }
    const c = kat.md; c[m.id] = ['ko', n + 1300]; if (m.k === 'snail') c[m.id] = ['angry', n + KAT.SNAIL * 1000]; if (!m.by || m.by === m.id) return; c[m.by] = ['smug', n + 1800];
    const e = m.k === 'rocket' ? '🚀' : (KAT_IT[m.k] || {}).e || '';
    if (m.id === me.id) { kat.foe = m.by; katSay(`😡 ${katNm(m.by)} ${e} 整你！追上去报仇`, 2000, 2); }
    else if (m.by === me.id) { const back = kat.foe === m.id; if (back) kat.foe = null; katSay(back ? `😎 报仇成功！${katNm(m.id)} 中招` : `😈 整到 ${katNm(m.id)} 了！`, 1600, 2); if (back) sfx.big(); }
  }
  function katPass(a, b) { // 名次变了：超车的得意、被超的生气；跟我有关、跟真人有关的才喊出来
    const n = performance.now(), i0 = a.indexOf(me.id), i1 = b.indexOf(me.id);
    for (const id of b) { const x = a.indexOf(id), y = b.indexOf(id); if (x < 0 || x === y) continue; const q = kat.md[id]; if (!q || q[1] < n) kat.md[id] = [y < x ? 'smug' : 'angry', n + 1400]; }
    if (i0 < 0 || i0 === i1 || !kat.me || kat.me.fin || n - (kat.passT || 0) < 1800) return;
    if (i1 < i0) { const beat = b.slice(i1 + 1).filter(id => a.indexOf(id) < i0), foe = beat.includes(kat.foe), hum = beat.find(id => !isBot(id)); if (!beat.length) return; kat.passT = n; if (foe) kat.foe = null; katSay(foe ? '😎 报仇成功！超过去了' : i1 === 0 ? '👑 你第一名了！' : hum ? `👋 超过 ${katNm(hum)} 了！` : `⬆️ 第 ${i1 + 1} 名`, foe || i1 === 0 || hum ? 1500 : 800, foe || i1 === 0 || hum ? 1 : 0); if (foe || i1 === 0) sfx.ok(); }
    else { const hum = b.slice(0, i1).find(id => !isBot(id) && a.indexOf(id) > i0); if (hum) { kat.passT = n; katSay(`😱 ${katNm(hum)} 超过你了！`, 1500, 1); fx.vib(25); } }
  }
  function katDraft(c, dt) { // 🌬️ 借风：紧紧跟在别人后面一下子，就会被吸过去冲一下（真人才有）
    let on = 0; if (c.dw < 0) { c.dw = Math.min(0, c.dw + dt); return; }
    if (c.v > 15 && c.bo <= 0 && c.sp <= 0 && c.sn <= 0 && !c.dr && c.y < 0.1) for (const id of kat.rk) { const o = id !== c.id && katOf(id); if (!o || !(o.v > 12)) continue; const dx = o.x - c.x, dz = o.z - c.z, s = Math.sin(c.h), q = Math.cos(c.h), f = dx * s + dz * q; if (f > 2.6 && f < 14 && Math.abs(dx * q - dz * s) < 1.9) { on = 1; break; } }
    c.dw = on ? c.dw + dt : Math.max(0, c.dw - dt * 2); if (c.dw >= KAT.DRAFT) { c.dw = -1.6; katBoost(c, 0.9, 1.3); katSay('🌬️ 借到风，冲！', 800); }
  }
  function katFeed(m) { // 左上角的小消息：只放跟真人有关的
    if (!kat || (isBot(m.id) && (!m.by || isBot(m.by)))) return;
    const a = `<b>${esc(katName(m.id))}</b>`, b = m.by ? `<b>${esc(katName(m.by))}</b>` : '', T = KAT_TH[kat.T.th];
    const h = m.k === 'blk' ? `🫧 ${a} 挡住了` : m.k === 'soap' ? `🧼 ${a} 踩到${m.by === m.id ? '自己的' : m.by ? ' ' + b + ' 的' : ''}肥皂` : m.k === 'snail' ? `🐌 ${b} 黏住 ${a}` : m.k === 'horn' ? `📢 ${b} 震到 ${a}` : m.k === 'mov' ? `${T.mov} ${a} 撞到${T.movN}` : m.k === 'rocket' ? `🚀 ${b} 撞飞 ${a}` : '';
    if (!h) return; kat.feed.push({ h, t: performance.now(), me: m.id === me.id || m.by === me.id }); if (kat.feed.length > 3) kat.feed.shift(); kat.feedDirty = 1;
  }
  function katUse(c) { // 用道具
    const k = c.it, G = katG(); if (!k || !G || c.sp > 0 || c.fin || katEl(G) < 0) return false; c.it = null;
    const m = { t: 'katu', id: c.id, k }, mine = c === kat.me;
    if (k === 'chili') katBoost(c, KAT.CHILI, KAT.CHILIK);
    else if (k === 'shield') c.sh = KAT.SHIELD;
    else if (k === 'soap') { m.n = c.id.slice(-5) + '.' + ++kat.sn; m.x = katNum(c.x - Math.sin(c.h) * 3.4, 1); m.z = katNum(c.z - Math.cos(c.h) * 3.4, 1); }
    else if (k === 'snail') { m.to = kat.rk.find(id => id !== c.id && katFoe(G, c.id, id) && !(katOf(id) || {}).fin) || null; if (!m.to) { c.it = k; if (mine) fx.toast('前面没有对手可以黏'); return false; } }
    else if (k === 'horn') { m.x = katNum(c.x, 1); m.z = katNum(c.z, 1); }
    else if (k === 'rocket') { c.rt = KAT.ROCKT; c.inv = KAT.ROCKT + 0.8; c.sn = 0; c.dr = 0; c.dc = 0; c.bo = 0; katBoost(c, KAT.ROCKT, KAT.ROCKK); if (mine) { sfx.boom(); katSay('🚀 抓稳！自动驾驶', 1500, 2); } }
    if (mine) { k === 'shield' ? sfx.pop() : k === 'soap' ? sfx.card() : k === 'horn' ? sfx.boom() : sfx.go(); fx.vib(20); }
    katApply(m); katNow(m); return true;
  }
  function katApply(m) { // 有人用了道具（自己用的、电脑用的、别人送来的）：这台手机管的车有没有中
    const G = katG(); if (!G || !kat) return;
    if (m.k === 'soap') { kat.soaps.push({ n: m.n, by: m.id, x: m.x, z: m.z, t: 0 }); if (kat.soaps.length > 16) kat.soaps.shift(); }
    if (m.k === 'horn') { const el = katEl(G); kat.rings.push({ x: m.x, z: m.z, t: 0 }); kat.T.mov.forEach((q, i) => { const [x, z] = katMovAt(kat.T, q, el); if (Math.hypot(x - m.x, z - m.z) < KAT.HORN_R + 5 && !katScared(q, el)) { kat.scare[i] = el; if (!isBot(m.id)) { const t = KAT_TH[kat.T.th]; kat.feed.push({ h: `${t.mov} ${t.movN}被 <b>${esc(katName(m.id))}</b> 吓飞了！`, t: performance.now(), me: m.id === me.id }); if (kat.feed.length > 3) kat.feed.shift(); kat.feedDirty = 1; } } }); if (m.id !== me.id && kat.me && Math.hypot(kat.me.x - m.x, kat.me.z - m.z) < 60) sfx.boom(); for (const c of katMine()) if (c.id !== m.id && katFoe(G, m.id, c.id) && c.y < 1.5 && Math.hypot(c.x - m.x, c.z - m.z) < KAT.HORN_R) katHit(c, 'horn', m.id); }
    if (m.k === 'snail') { kat.fly.push({ a: m.id, b: m.to, t: 0 }); const c = katMine().find(q => q.id === m.to); if (c) katHit(c, 'snail', m.id); }
    const u = katOf(m.id); if (u && u !== kat.me && !kat.bots[m.id]) { if (m.k === 'shield') u.sh = 1; if (m.k === 'rocket') u.rt = u.bo = 1; u.it = null; } // 别人的车：马上看到效果（下一包位置会再对一次）
  }
  function katMyFinish(c) {
    const ms = c.fin, G = katG(); sfx.win(); fx.vib(60); kat.in.l = kat.in.r = kat.in.d = 0;
    if (G) katFinSave(G, ms);
  }
  function katFinSave(G, ms) { // 冲线那一下刚好断网：存不进去就每 3 秒再试
    const seed = G.seed, k0 = kat, end = () => { k0.finAt = performance.now(); }; kat.finAt = 1e15;
    katSave(st => { const g = st.g; if (!g || st.game !== 'kart' || g.seed !== seed || g.ph !== 'play') return false; g.fin = g.fin || {}; if (g.fin[me.id]) return false; g.fin[me.id] = ms; }).then(end, end);
  }
  // ── 名次：跑完的照时间，没跑完的照跑了多远 ──
  function katRank(G) {
    const fin = G.fin || {}, f = id => fin[id] || (katOf(id) || {}).fin || 0, t = id => { const c = katOf(id); return c ? c.tot : -1e6; };
    return G.ids.slice().sort((a, b) => { const fa = f(a), fb = f(b); return fa && fb ? fa - fb : fa ? -1 : fb ? 1 : t(b) - t(a); });
  }
  // ── 电脑车（房主手机上跑）/ 跑完的人自动驾驶 ──
  function katAuto(c, dt, el) {
    const T = kat.T, N = T.N; let ax, az;
    if (c.cut >= 0) { const q = T.cuts[c.cut], j = c.cj + 4; if (j >= q.N - 1) { const i = (q.b + 4) % N; ax = T.px[i]; az = T.pz[i]; } else { ax = q.px[j]; az = q.pz[j]; } }
    else {
      const la = 4 + Math.round(c.v / 7), i = (c.i + la) % N, care = c.care == null ? 0.8 : c.care;
      c.ltT = (c.ltT || 0) - dt; if (c.ltT <= 0) { c.ltT = 2 + Math.random() * 3; c.lt0 = (Math.random() * 2 - 1) * (T.hw - 2.8); }
      let lt = c.lt0 || 0; const sn = c.seen || (c.seen = {}), see = (key, f) => { if (sn[key] == null) sn[key] = Math.random() < care; if (sn[key]) f(); }; // 每个障碍看到一次才决定躲不躲（越厉害的电脑越常躲）
      for (let k = 0; k < T.mov.length; k++) { const m = T.mov[k], d = katWrap(m.i - c.pr, N); if (d > 0 && d < 13) { const ml = katMovAt(T, m, el + d * T.ds / Math.max(8, c.v))[2]; if (Math.abs(ml - lt) < 3.4) see('m' + k + ':' + c.lapN, () => { lt = ml > 0 ? ml - 4.6 : ml + 4.6; }); } }
      for (let k = 0; k < T.pud.length; k++) { const p = T.pud[k], d = katWrap(p.i - c.pr, N); if (d > 0 && d < 11 && Math.abs(p.lat - lt) < p.r + 1.5) see('p' + k + ':' + c.lapN, () => { lt = p.lat > 0 ? p.lat - p.r - 2.2 : p.lat + p.r + 2.2; }); }
      for (const s of kat.soaps) if (!s.dead && s.i != null) { const d = katWrap(s.i - c.pr, N); if (d > 0 && d < 9 && Math.abs(s.lat - lt) < 2.2) see('s' + s.n, () => { lt = s.lat > 0 ? s.lat - 3 : s.lat + 3; }); }
      if (!c.it && c.itR <= 0 && !c.fin) for (const b of T.boxes) { const d = katWrap(b.i - c.pr, N); if (d > 0 && d < 12 && Math.abs(b.lat - lt) < 2.6 && (kat.boxT[T.boxes.indexOf(b)] || 0) <= performance.now()) lt = b.lat; }
      for (const p of T.pads) { const d = katWrap(p.i - c.pr, N); if (d > 0 && d < 12 && Math.abs(p.lat - lt) < 4.5) lt = p.lat; }
      lt = clamp(lt, -(T.hw - 1.6), T.hw - 1.6); c.lt = (c.lt == null ? lt : c.lt + (lt - c.lt) * Math.min(1, dt * 3));
      ax = T.px[i] + T.nx[i] * c.lt; az = T.pz[i] + T.nz[i] * c.lt;
    }
    const e = katAd(Math.atan2(ax - c.x, az - c.z), c.h), s = clamp(-e * 2.6, -1, 1);
    let d = false;
    if (c.pro && c.cut < 0 && !c.fin) { const i2 = (c.i + 9) % N, bend = Math.abs(katAd(Math.atan2(T.tx[i2], T.tz[i2]), Math.atan2(T.tx[c.i], T.tz[c.i]))); d = c.dr ? bend > 0.32 && Math.abs(s) > 0.15 && s * c.dd > 0 : bend > 0.8 && Math.abs(s) > 0.5 && Math.abs(c.lat) < T.hw - 2; }
    if (c.stuck > 1.2 || c.ww > 1.5) katReset(c); // 卡住 / 开反了：放回路中间
    return { s, d };
  }
  function katBotItem(b, dt) {
    if (!b.it || b.fin) { b.itW = null; b.itH = 0; return; }
    if (b.itW == null) { b.itW = 0.7 + Math.random() * 2.2; b.itH = 0; } b.itW -= dt; b.itH += dt; if (b.itW > 0) return;
    const T = kat.T, others = () => Object.values(kat.pos).concat(Object.values(kat.bots), kat.me ? [kat.me] : []).filter(o => o !== b && !o.fin); let use = true;
    if (b.it === 'horn') use = b.itH > 6 || others().some(o => Math.hypot(o.x - b.x, o.z - b.z) < KAT.HORN_R * 0.75);
    else if (b.it === 'soap') use = b.itH > 5 || others().some(o => { const d = b.tot - o.tot; return d > 1 && d < 8; });
    else if (b.it === 'chili') { const i2 = (b.i + 12) % T.N; use = b.itH > 4 || Math.abs(katAd(Math.atan2(T.tx[i2], T.tz[i2]), Math.atan2(T.tx[b.i], T.tz[b.i]))) < 0.25; }
    else if (b.it === 'shield' || b.it === 'rocket') use = true;
    if (use && !kat.botsHold) { katUse(b); b.itW = null; }
  }
  function katBotsEnsure(G) { // 电脑车归房主管；换房主了就接过来 / 交出去
    const T = kat.T;
    if (role === 'host') {
      G.ids.forEach((id, k) => {
        if (!isBot(id) || kat.bots[id]) return;
        const b = katCar(id, T, k), p = kat.pos[id], o = !(p && p.tx != null) && kat.old && kat.old.b[id], lv = G.lv === 'easy' ? 0 : G.lv === 'hard' ? 2 : 1, r = rng32((G.seed ^ (k * 7919)) >>> 0), u = r();
        b.skill = [0.8, 0.87, 0.94][lv] + u * 0.08; b.care = [0.45, 0.72, 0.9][lv] + u * 0.08; b.pro = lv === 2 || (lv === 1 && u > 0.6);
        if (p && p.tx != null) { Object.assign(b, { x: p.x, z: p.z, h: p.h, va: p.va, v: p.v, tot: p.tot, fin: p.fin || 0 }); b.i = katNear(T, b.x, b.z, 0, 0, T.N - 1); b.pr = b.i; b.lapN = Math.max(0, Math.floor(b.tot / T.N)); }
        if (o) Object.assign(b, o, { slot: k }); // 房主重新整理：电脑车接着跑，不回起点
        if ((G.fin || {})[id]) b.fin = G.fin[id];
        kat.bots[id] = b; delete kat.pos[id];
      });
    } else for (const [id, b] of Object.entries(kat.bots)) { kat.pos[id] = katRemote(b); delete kat.bots[id]; }
  }
  const katRemote = c => ({ id: c.id, x: c.x, z: c.z, h: c.h, va: c.va, v: c.v, y: 0, st: 0, tot: c.tot, slot: c.slot, tx: null, spA: 0, fin: c.fin || 0 });
  function katCollide() { // 车撞车：只推这台手机管的车
    const all = Object.values(kat.pos).concat(Object.values(kat.bots), kat.me ? [kat.me] : []), R2 = KAT.CR * 2;
    for (const a of katMine()) for (const b of all) {
      if (a === b || a.y > 0.8 || (b.y || 0) > 0.8) continue; const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d >= R2 || d < 1e-3) continue; if (b.rt > 0 && !(a.rt > 0) && a.inv <= 0 && !a.fin && katFoe(katG(), a.id, b.id)) katHit(a, 'rocket', b.id);
      const k = (R2 - d) * 0.5 / d; a.x += dx * k; a.z += dz * k;
      const ahead = dx * Math.sin(a.va) + dz * Math.cos(a.va); if (ahead < 0) a.v *= 0.985; // 我在后面顶到人：稍微慢一点
      if (a === kat.me && a.bump <= 0) { a.bump = 0.35; sfx.tap(); fx.vib(10); }
    }
  }
  // ── 网络：位置 ──
  const katFl = c => (c.dr ? 1 : 0) | (c.bo > 0 ? 2 : 0) | (c.sp > 0 ? 4 : 0) | (c.sh > 0 ? 8 : 0) | (c.sn > 0 ? 16 : 0) | (c.fin ? 32 : 0) | (c.sl > 0 ? 64 : 0) | (c.rt > 0 ? 128 : 0);
  const katMsg = c => ({ t: 'katm', id: c.id, x: katNum(c.x, 2), z: katNum(c.z, 2), h: katNum(c.h, 3), a: katNum(c.va, 3), v: katNum(c.v, 1), y: katNum(c.y, 1), s: katNum(c.st, 1), p: katNum(c.tot, 2), f: katFl(c), d: c.dr ? c.dd : 0, g: kat.seed, e: katNum(katEl({ seed: kat.seed }), 1), n: c.fin || 0 });
  function katNet(m) { // 别人的车：记下在哪、往哪、多快；画的时候照速度往前推
    const G = katG(), now = performance.now(); let p = kat.pos[m.id];
    if (G && m.g === G.seed && m.e - katEl(G) > 6) kat.tOff += m.e - katEl(G); // 半路进来 / 手机睡着过：比赛的时间跟大家一样（慢几秒开始的不动）
    if (!p) p = kat.pos[m.id] = { id: m.id, x: m.x, z: m.z, h: m.h, va: m.a, v: m.v, y: 0, st: 0, tot: m.p, slot: G ? Math.max(0, G.ids.indexOf(m.id)) : 0, tx: null, spA: 0 };
    if (p.tx == null || Math.hypot(m.x - p.x, m.z - p.z) > 30) { p.x = m.x; p.z = m.z; p.h = m.h; }
    Object.assign(p, { tx: m.x, tz: m.z, th: m.h, va: m.a, v: m.v, ty: m.y || 0, st: m.s || 0, nt: now, tp: m.p, dr: m.f & 1, dd: m.d || 0, bo: m.f & 2 ? 1 : 0, sp: m.f & 4 ? 1 : 0, sh: m.f & 8 ? 1 : 0, sn: m.f & 16 ? 1 : 0, fin: m.f & 32 ? m.n || p.fin || 1e12 : 0, sl: m.f & 64 ? 1 : 0, rt: m.f & 128 ? 1 : 0 });
  }
  function katSmooth(dt, now) {
    for (const p of Object.values(kat.pos)) {
      if (p.tx == null) continue;
      const age = Math.min(1, (now - p.nt) / 1000), gx = p.tx + Math.sin(p.va) * p.v * age, gz = p.tz + Math.cos(p.va) * p.v * age, k = Math.min(1, dt * 9);
      p.x += (gx - p.x) * k; p.z += (gz - p.z) * k; p.h += katAd(p.th, p.h) * Math.min(1, dt * 10); p.y += ((p.ty || 0) - p.y) * Math.min(1, dt * 12);
      p.tot = p.tp + p.v * age / kat.T.ds; if (p.sp) p.spA += dt * 13; else p.spA = 0;
    }
  }
  // ── 倾斜手机转弯 ──
  function katRollDeg(be, ga, ang) { // 手机重力在「画面左右方向」的分量 → 往哪边歪了几度（直拿、横拿、平放都可以）
    const b = be * Math.PI / 180, g = ga * Math.PI / 180, so = window.screen && screen.orientation, o = ang != null ? ang : so && typeof so.angle === 'number' ? so.angle : +window.orientation || 0;
    const gx = o === 90 ? Math.sin(b) : o === 270 || o === -90 ? -Math.sin(b) : o === 180 ? -Math.cos(b) * Math.sin(g) : Math.cos(b) * Math.sin(g);
    return Math.asin(clamp(gx, -1, 1)) * 180 / Math.PI;
  }
  function katTiltOn() {
    if (!kat) return; katTiltOff(); kat.tiltOk = 0; kat.tiltFail = 0; kat.tiltA = 0;
    kat.tiltL = e => { if (!kat || e.beta == null || e.gamma == null) return; kat.tiltOk = 1; kat.tiltFail = 0; kat.tiltA = katRollDeg(e.beta, e.gamma); };
    window.addEventListener('deviceorientation', kat.tiltL);
    const k0 = kat; kat.tiltTo = setTimeout(() => { if (kat === k0 && katSet.tilt && !kat.tiltOk) { kat.tiltFail = 1; fx.toast('读不到倾斜感应，先用按钮转弯'); katSheetSync(); } }, 1500); // 1.5 秒没反应 → 照样用按钮
  }
  function katTiltOff() { if (!kat) return; if (kat.tiltL) window.removeEventListener('deviceorientation', kat.tiltL); clearTimeout(kat.tiltTo); kat.tiltL = null; kat.tiltOk = 0; }
  async function katTiltAsk() { // iPhone 要先问（一定要在按的那一下问）
    const D = window.DeviceOrientationEvent; if (!D) { fx.toast('这台手机没有倾斜感应，用按钮转弯'); return false; }
    if (typeof D.requestPermission === 'function') { try { if ((await D.requestPermission()) !== 'granted') { fx.toast('没有给倾斜感应的权限，用按钮转弯就好'); return false; } } catch { fx.toast('没有给倾斜感应的权限，用按钮转弯就好'); return false; } }
    return true;
  }
  function katRecenter() { if (!kat) return; kat.tilt0 = kat.tiltA || 0; sfx.tap(); } // 回正：现在拿手机的角度 = 直走
  async function katSetTilt(on) { if (!on) { katSetSave({ tilt: false }); katTiltOff(); return false; } if (!(await katTiltAsk())) return false; katSetSave({ tilt: true }); if (kat) { kat.tilt0 = 0; katTiltOn(); } return true; }
  function katSheetSync() {
    const q = id => document.getElementById(id); if (!q('katSheet')) return;
    q('katOptTilt').checked = !!katSet.tilt; q('katOptSens').value = katSet.sens || 1; q('katSensT').textContent = (+katSet.sens || 1).toFixed(1) + ' 倍';
    $$('#katSheet [data-katctl]').forEach(b => b.classList.toggle('on', b.dataset.katctl === katSet.ctl));
    q('katTyMsg').textContent = katSet.tilt && kat && kat.tiltFail ? '这台手机读不到倾斜感应，现在用按钮。' : '';
    const cv = q('katCv'); if (cv) cv.classList.toggle('tilt', !!katSet.tilt);
  }
  function katInput() { // 我的手：按钮 / 方向盘 / 键盘 / 倾斜，全部加起来
    const I = kat.in, k = I.keys; let s = (I.r || k.arrowright || k.d ? 1 : 0) - (I.l || k.arrowleft || k.a ? 1 : 0) + (I.wh || 0);
    if (katSet.tilt && kat.tiltOk) { let a = kat.tiltA - (kat.tilt0 || 0); a = Math.abs(a) < 1.5 ? 0 : a - Math.sign(a) * 1.5; s += clamp(a / (22 / (+katSet.sens || 1)), -1, 1); }
    return { s: clamp(s, -1, 1), d: !!(I.d || k[' '] || k.shift) };
  }
  // 准备画面（开始前）：这台手机怎么转弯，先选好（存在手机里）
  const katRdyHTML = () => `<div class="rdy-lbl">这台手机怎么转弯（只存在你的手机）</div><div class="kat-rdy" id="katRdy"><div class="kat-row"><span><b>转弯</b><small>车自己会加油，你只管转弯</small></span><div class="kat-two"><button class="${katSet.ctl !== 'wheel' ? 'on' : ''}" data-katctl="btn">◀ ▶ 按钮</button><button class="${katSet.ctl === 'wheel' ? 'on' : ''}" data-katctl="wheel">🎡 拖方向盘</button></div></div><label class="kat-row"><span><b>🌀 倾斜手机转弯</b><small>把手机当方向盘左右歪；按钮照样可以用。默认关</small></span><input type="checkbox" class="kat-sw" id="katRdyTilt" ${katSet.tilt ? 'checked' : ''}></label></div>`;
  document.addEventListener('click', async e => { // 准备画面 / 设定里的「转弯方式」按钮（画面常常重画，所以挂在最外面）
    const t = e.target; if (!t || !t.closest) return;
    const b = t.closest('[data-katctl]');
    if (b) { katSetSave({ ctl: b.dataset.katctl }); sfx.tap(); $$('[data-katctl]').forEach(x => x.classList.toggle('on', x.dataset.katctl === katSet.ctl)); if (kat) { kat.in.l = kat.in.r = 0; kat.in.wh = 0; if (katG()) render(); } return; }
    if (t.id === 'katRdyTilt') { const ok = await katSetTilt(t.checked); t.checked = ok; sfx.tap(); }
  });

  // ── 重新整理 / 离开再回来：每秒记一次，回来接着跑（时间也接着走，不然会算成比别人快）──
  function katKeep(G, now, el) {
    if (now - (kat.kept || 0) < 1000 || G.ph !== 'play' || !kat.me || katLocal(G)) return; kat.kept = now;
    const c = o => { const q = { ...o }; delete q.seen; delete q.sent; return q; }, b = {}; if (role === 'host') for (const id in kat.bots) b[id] = c(kat.bots[id]);
    rel.put('kart:' + kat.key, () => ({ k: kat.key, at: Date.now(), e: el, me: c(kat.me), b, st: kat.st }), 1); // 用 rel：关掉分页、从链接再开也接得上（以前 sessionStorage 是空的，回到起点）
  }
  function katBack(g) {
    try { const q = rel.get('kart:' + kat.key); if (!q || q.k !== kat.key || !kat.me || g.ph !== 'play') return; kat.old = q; if (q.st) kat.st = q.st; kat.gone = 1; Object.assign(kat.me, q.me, { v: Math.min(7, q.me.v) }); const e = q.e + Math.max(0, Date.now() - q.at) / 1000; if (e > katEl(g)) kat.tOff += e - katEl(g); } catch {}
  }

  // ── 开一局 / 收掉 ──
  function katStop() { if (!kat) return; gfxMkOff(kat); katTiltOff(); cancelAnimationFrame(kat.raf); katPeopleOff(); window.removeEventListener('keydown', kat.kd); window.removeEventListener('keyup', kat.ku); window.removeEventListener('pointerup', kat.pu); window.removeEventListener('pointercancel', kat.pu); if (kat.r3) { try { kat.r3.renderer.dispose(); kat.r3.renderer.domElement.remove(); } catch {} } kat = null; }
  function katPeopleOff() { const C = kat && ((kat.r3 && kat.r3.cars) || kat.mkC); if (C) for (const id in C) { const a = C[id].a; if (a) a.dispose(); } if (kat) kat.mkC = null; }
  function katSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (kat && kat.key === key) return kat; katStop();
    const T = katTrack(g.trk || 0);
    kat = { key, seed: g.seed, T, laps: g.laps || 3, canvas: document.createElement('canvas'), me: null, bots: {}, pos: {}, soaps: [], rings: [], fly: [], puffs: [], boxT: [], feed: [], st: {}, md: {}, hd: {}, scare: {}, foe: null, rk: g.ids.slice(), sn: 0, in: { l: 0, r: 0, d: 0, wh: 0, keys: {} }, last: performance.now(), sent: 0, hud: 0, rkT: 0, hostT: 0, tOff: 0, camH: null, tilt0: 0, tiltA: 0, shake: 0, hurt: 0, note: null, ema: 0.016 };
    kat.canvas.className = 'kat2d';
    const k = g.ids.indexOf(me.id); if (k >= 0) { kat.me = katCar(me.id, T, k); katBack(g); if ((g.fin || {})[me.id]) kat.me.fin = g.fin[me.id]; }
    katBotsEnsure(g);
    kat.kd = e => { if (!kat) return; const kk = (e.key || '').toLowerCase(); if (['arrowleft', 'arrowright', 'a', 'd', ' ', 'shift'].includes(kk)) { kat.in.keys[kk] = 1; if (kk.startsWith('arrow') || kk === ' ') e.preventDefault(); } if (e.repeat) return; if (kk === 'e' || kk === 'enter' || kk === 'arrowup') { if (kat.me) katUse(kat.me); } };
    kat.ku = e => { if (kat) delete kat.in.keys[(e.key || '').toLowerCase()]; };
    // 重画时按钮会被换掉：手指放开一律在 window 收
    kat.pu = e => { if (!kat) return; const I = kat.in, pid = e.pointerId; if (I.lp === pid) { I.l = 0; I.lp = null; } if (I.rp === pid) { I.r = 0; I.rp = null; } if (I.dp === pid) { I.d = 0; I.dp = null; } if (I.wp === pid) { I.wh = 0; I.wp = null; const w = $('#katWheel'), kn = $('#katKnob'); if (w) w.classList.remove('on'); if (kn) kn.style.transform = ''; } $$('#katPad .kat-b.on').forEach(b => { if (b.dataset.pid === String(pid)) b.classList.remove('on'); }); };
    window.addEventListener('keydown', kat.kd); window.addEventListener('keyup', kat.ku); window.addEventListener('pointerup', kat.pu); window.addEventListener('pointercancel', kat.pu);
    if (katSet.tilt) katTiltOn();
    const loop = () => { if (!kat || kat.key !== key) return; katFrame(); kat.raf = requestAnimationFrame(loop); }; kat.raf = requestAnimationFrame(loop);
    if (!window.__katNo3d) cmLoad3().then(ok => { if (kat && kat.key === key) { if (ok) kat3Init(); else kat.no3d = 1; } }); else kat.no3d = 1; // 3D 慢慢载，载好之前先画 2D
    return kat;
  }
  // ── 房主：记电脑跑完的时间、决定整场结束 ──
  function katHostTick(G, el) {
    if (kat.saving) return; const fin = G.fin || {}, add = {};
    for (const [id, b] of Object.entries(kat.bots)) if (b.fin && !fin[id]) add[id] = Math.round(b.fin);
    const all = { ...fin, ...add }, hum = G.ids.filter(id => !isBot(id)), ts = Object.values(all), first = ts.length ? Math.min(...ts) : 0;
    const over = (hum.length ? hum.every(id => all[id]) : G.ids.every(id => all[id])) || (first && el * 1000 > first + KAT.END_AFTER * 1000) || el > KAT.MAXT;
    if (!over && !Object.keys(add).length) return;
    const prog = {}; if (over) for (const id of G.ids) if (!all[id]) { const c = katOf(id); if (c && c.fin && c.fin < 1e9) { add[id] = c.fin; continue; } prog[id] = c ? c.tot : -99; }
    const seed = G.seed, full = kat.laps * kat.T.N; kat.saving = 1;
    const done = () => { if (kat) kat.saving = 0; };
    katSave(st => { const g = st.g; if (!g || st.game !== 'kart' || g.seed !== seed || g.ph !== 'play') return false; g.fin = { ...(g.fin || {}), ...add }; if (over) katOver(st, prog, full); }).then(done, done);
  }
  function katOver(st, prog, full) {
    const g = st.g, fin = g.fin || {};
    const rank = g.ids.slice().sort((a, b) => (fin[a] && fin[b] ? fin[a] - fin[b] : fin[a] ? -1 : fin[b] ? 1 : (prog[b] || 0) - (prog[a] || 0)));
    g.rank = rank; g.pct = {}; rank.forEach(id => { if (!fin[id]) g.pct[id] = clamp(Math.round((prog[id] || 0) / full * 100), 0, 99); }); g.ph = 'over';
    if (kat) { const S = id => katS(id), at = id => rank.indexOf(id), mv = KAT_TH[kat.T.th].movN; g.fun = rcFun(rank, [
      [id => (S(id).low >= 4 && at(id) <= 1 ? S(id).low - at(id) : 0), 3, (id, v) => `🚀 逆袭王：从第 ${S(id).low} 追到第 ${at(id) + 1}`],
      [id => S(id).hit, 3, (id, v) => `🤕 全场沙包：被整 ${v} 次`],
      [id => S(id).by, 2, (id, v) => `😈 最坏心：整到人 ${v} 次`],
      [id => (at(id) > 0 ? S(id).lead : 0), 12, (id, v) => `😭 带头跑了 ${Math.round(v)} 秒，还是没赢`],
      [id => S(id).own, 1, () => '🧼 踩到自己丢的肥皂'],
      [id => S(id).mov, 2, (id, v) => `💥 跟${mv}有仇：撞了 ${v} 次`],
      [id => S(id).dr, 8, (id, v) => `🌀 甩尾王：甩了 ${Math.round(v)} 秒`],
      [id => S(id).blk, 1, () => '🫧 泡泡盾救了一命'],
    ], (id, i) => (i === 0 ? '👑 一路稳稳开到底' : i === rank.length - 1 ? (fin[id] ? '🐢 最后一名请喝水' : '🐢 还在路上看风景') : ['🙂 安全驾驶，零投诉', '😎 开得很帅，就是不够快', '🎧 听着歌慢慢开', '🍿 边开边看别人撞'][(g.seed + i) % 4])); }
    if (g.team) { // 组队：照名次拿分（第一名 = 人数那么多分），加起来多的那队赢；一样多就看谁有第一名
      const tp = [0, 0]; rank.forEach((id, i) => { tp[g.team[id]] += rank.length - i; }); g.tp = tp; g.winT = tp[0] > tp[1] ? 0 : tp[1] > tp[0] ? 1 : g.team[rank[0]];
      awardTeam(st, rank.filter(id => g.team[id] === g.winT));
    } else award(st, rank);
  }

  // ── 每一格 ──
  function katFrame() {
    const G = katG(); if (!G || !kat) return;
    const now = performance.now(), dt = Math.min(0.05, (now - kat.last) / 1000); kat.last = now;
    const el = katEl(G), run = G.ph === 'play' && el >= 0, me_ = kat.me;
    if (G.ph === 'play' && el < 0) { const n = Math.ceil(-el); if (n <= 3 && fx.once('katc:' + G.seed + ':' + n)) sfx.tick(); }
    if (run && fx.once('katgo:' + G.seed)) sfx.go();
    if (me_ && !run && G.ph === 'play') { const d = kat.in.d || kat.in.keys[' '] || kat.in.keys.shift; if (!d) kat.dp = null; else if (kat.dp == null) kat.dp = el; }
    if (run && !kat.gone) { kat.gone = 1; if (me_ && el < 1 && kat.dp != null) { if (kat.dp > -1.25) { me_.v = 12; katBoost(me_, 1.2, 1.45); katSay('🚀 完美起步！', 1100, 2); sfx.big(); } else katSay('💨 按太早了，没喷到', 1100, 2); } if (role === 'host' && el < 1) for (const b of Object.values(kat.bots)) if (b.pro && Math.random() < 0.4) { b.v = 8; katBoost(b, 0.8, 1.35); } }
    if (run && G.ph === 'play') { for (const id of G.ids) { const c = katOf(id); if (c && c.dr) katS(id).dr += dt; } if (el > 6) { const c = katOf(kat.rk[0]); if (c && !c.fin) katS(c.id).lead += dt; } }
    katBotsEnsure(G); kat.over = G.ph === 'over'; katKeep(G, now, el);
    if (me_ && (G.fin || {})[me.id] && !me_.fin) me_.fin = G.fin[me.id];
    if (me_ && me_.fin && G.ph === 'play' && !(G.fin || {})[me.id] && now - (kat.finAt || 0) > 3000 && navigator.onLine !== false) katFinSave(G, me_.fin);
    kat.shake = Math.max(0, kat.shake - dt); kat.hurt = Math.max(0, kat.hurt - dt);
    if (run || G.ph === 'over') {
      const n = kat.rk.length;
      if (me_) {
        const auto = me_.fin || G.ph === 'over'; me_.k = auto ? 0.8 : 1 + KAT.CATCH * (n > 1 ? Math.max(0, kat.rk.indexOf(me.id)) / (n - 1) : 0); // 越后面车越快一点点（大家挤在一起才好玩）
        if (!auto && me_.ww > 3) { katReset(me_); me_.h = me_.va = Math.atan2(kat.T.tx[me_.i], kat.T.tz[me_.i]); fx.toast('帮你转回来了'); }
        if (!auto && me_.stuck > 2.5) katReset(me_);
        if (!auto) katDraft(me_, dt);
        katStep(me_, auto || kat.autoMe || me_.rt > 0 ? katAuto(me_, dt, el) : katInput(), dt, el, true); // autoMe：测试用，让电脑帮我开
      }
      if (role === 'host') {
        const hum = G.ids.filter(id => !isBot(id)).map(id => katOf(id)).filter(c => c && !c.fin), lead = hum.length ? Math.max(...hum.map(c => c.tot)) : null;
        for (const b of Object.values(kat.bots)) {
          b.k = b.fin || G.ph === 'over' ? 0.8 : (b.skill || 0.9) + (lead == null ? 0 : clamp((lead - b.tot) / 30, -1, 1) * 0.07); // 领先真人太多会放慢，落后会追
          if (!kat.botsOff) { katStep(b, katAuto(b, dt, el), dt, el, false); if (G.ph === 'play') katBotItem(b, dt); } // botsOff：测试用，电脑先停着
          if (now - (b.sent || 0) > KAT.BSEND) { b.sent = now + Math.random() * 20; katSend(katMsg(b)); }
        }
      }
      katCollide();
      if (me_ && now - kat.sent > KAT.SEND) { kat.sent = now; katSend(katMsg(me_)); }
      if (role === 'host' && G.ph === 'play' && now - kat.hostT > 250) { kat.hostT = now; katHostTick(G, el); }
    } else { // 倒数的时候：慢慢送就好
      if (role === 'host') for (const b of Object.values(kat.bots)) { if (now - (b.sent || 0) > 400) { b.sent = now; katSend(katMsg(b)); } }
      if (me_ && now - kat.sent > 400) { kat.sent = now; katSend(katMsg(me_)); }
    }
    katSmooth(dt, now);
    for (const s of kat.soaps) { s.t += dt; if (s.i == null) { s.i = katNear(kat.T, s.x, s.z, 0, 0, kat.T.N - 1); s.lat = (s.x - kat.T.px[s.i]) * kat.T.nx[s.i] + (s.z - kat.T.pz[s.i]) * kat.T.nz[s.i]; } }
    kat.soaps = kat.soaps.filter(s => !s.dead && s.t < KAT.SOAP_T);
    for (const r of kat.rings) r.t += dt; kat.rings = kat.rings.filter(r => r.t < 0.6);
    for (const f of kat.fly) f.t += dt; kat.fly = kat.fly.filter(f => f.t < 0.7);
    if (now - kat.rkT > 200) { kat.rkT = now; const r0 = kat.rk; kat.rk = G.ph === 'over' && G.rank ? G.rank.slice() : katRank(G); if (run && G.ph === 'play' && el > 5) { katPass(r0, kat.rk); kat.rk.forEach((id, i) => { const s = katS(id); if (el > 12 && i + 1 > s.low) s.low = i + 1; });
      const a = katOf(kat.rk[0]), b = katOf(kat.rk[1]), full = kat.laps * kat.T.N; if (a && b && !kat.duel && !a.fin && full - a.tot < 22 && a.tot - b.tot < 5) { kat.duel = 1; katSay(me_ && (a === me_ || b === me_) ? '🔥 就差一点点，冲啊！' : `🔥 ${katNm(a.id)} 和 ${katNm(b.id)} 抢第一！`, 1800, 3); sfx.drum(); } } }
    katDraw(G, el, dt);
    if (now - kat.hud > 80) { kat.hud = now; katHud(G, el); }
  }
  // ── HUD（DOM）──
  function katHud(G, el) {
    const q = id => document.getElementById(id), cv = q('katCv'); if (!cv) return; const m = kat.me, now = performance.now(), n = G.ids.length, T = kat.T;
    const focus = m || katOf(kat.rk[0]), rk = focus ? Math.max(0, kat.rk.indexOf(focus.id)) + 1 : 1;
    const set = (id, v) => { const e = q(id); if (e && e.textContent !== v) e.textContent = v; };
    set('katPosN', String(rk)); set('katPosT', '/' + n + ' 名'); { const im = q('katFace'), u = focus && katHead(focus, now); if (im && u && im.src !== u.src) { im.src = u.src; im.classList.remove('bump'); void im.offsetWidth; im.classList.add('bump'); } const lp = q('katLap'); if (lp) lp.classList.toggle('last', !!focus && Math.floor(focus.tot / T.N) === kat.laps - 1 && G.ph === 'play'); }
    const lap = focus ? clamp(Math.floor(focus.tot / T.N) + 1, 1, kat.laps) : 1; set('katLapN', `第 ${lap}/${kat.laps} 圈`);
    set('katTime', m && m.fin ? katTime(m.fin) : katTime(Math.max(0, el) * 1000).slice(0, -1));
    cv.classList.toggle('fin', !m || !!m.fin || G.ph === 'over'); cv.classList.toggle('hurt', kat.hurt > 0); cv.classList.toggle('slug', !!m && m.sn > 0 && !m.fin); cv.classList.toggle('tilt', !!katSet.tilt); cv.classList.toggle('flat', !kat.r3);
    const ib = q('katItem'); if (ib && m) { const e = m.itR > 0 ? KAT_IT[KAT_IK[Math.floor(now / 90) % KAT_IK.length]].e : m.it ? KAT_IT[m.it].e : '🎁'; set('katItemE', e); set('katItemT', m.it ? KAT_IT[m.it].n : '道具'); ib.classList.toggle('has', !!m.it); }
    const db = q('katDrift'); if (db && m) { db.style.setProperty('--cd', m.dr ? Math.min(1, m.dc / KAT.D2).toFixed(2) : '0'); db.classList.toggle('l1', m.dr && m.dc >= KAT.D1 && m.dc < KAT.D2); db.classList.toggle('l2', m.dr && m.dc >= KAT.D2); }
    const w = q('katWarn'); if (w) { const on = !!m && !m.fin && m.ww > 0.7 && el > 0; w.classList.toggle('on', on); if (on) set('katWarn', '↩️ 方向反了！'); }
    const mg = q('katMsg');
    if (mg) {
      let h = '', sm = 0;
      if (G.ph === 'play' && el < 0) h = `<h4>${Math.ceil(-el) > 3 ? '🏁' : Math.ceil(-el)}</h4><p>${T.e} ${T.n} · ${kat.laps} 圈 · 车自己会加油，你只管转弯</p><p>数到 <b>1</b> 才按住 💨 = 🚀 起步喷火</p><p class="m">转弯：${katCtlName()} · 右上角 ⚙️ 可以换</p>`;
      else if (G.ph === 'play' && el < 0.9) { h = '<h5>冲！</h5>'; sm = 1; }
      else if (G.ph === 'play' && m && m.fin) { const pl = Object.entries({ ...(G.fin || {}), [me.id]: m.fin }).sort((a, b) => a[1] - b[1]).findIndex(x => x[0] === me.id) + 1; h = `<h5>🏁 第 ${pl} 名</h5><p>${katTime(m.fin)}</p><p class="m">等其他人跑完…</p>`; }
      else if (kat.note && kat.note.t > now) { h = `<h5>${kat.note.h}</h5>`; sm = 1; }
      else if (G.ph === 'play' && !m) h = '<h5>你在旁边看</h5><p class="m">下一局就有你</p>';
      if (kat.msgH !== h) { kat.msgH = h; mg.innerHTML = h; mg.classList.toggle('on', !!h); mg.classList.toggle('sm', !!sm); }
    }
    kat.feed = kat.feed.filter(f => now - f.t < 3500 || ((kat.feedDirty = 1), false));
    const fd = q('katFeed'); if (fd && (kat.feedDirty || fd.childElementCount !== kat.feed.length)) { kat.feedDirty = 0; fd.innerHTML = kat.feed.map(f => `<div class="${f.me ? 'me' : ''}">${f.h}</div>`).join(''); }
    { const n = performance.now(); if (!(n - kat.mnT < 45)) { kat.mnT = n; katMini(G, el); } } /* 小地图一秒画 20 次就够 */
  }
  function katMapXY(T, w, h, pad) { const [x0, z0, x1, z1] = T.box, s = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (z1 - z0)), ox = (w - (x1 - x0) * s) / 2 - x0 * s, oz = (h - (z1 - z0) * s) / 2 - z0 * s; return { s, f: (x, z) => [x * s + ox, z * s + oz] }; }
  function katMapDraw(ctx, T, w, h, full) { // 整条赛道的小图（小地图底图；full = 检查用的大图，连加速带 / 礼物盒 / 障碍都画）
    const th = KAT_TH[T.th], { s, f } = katMapXY(T, w, h, full ? 20 : 7), line = (X, Z, closed, lw, col) => { ctx.beginPath(); for (let i = 0; i < X.length; i++) { const [x, y] = f(X[i], Z[i]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } if (closed) ctx.closePath(); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.stroke(); };
    ctx.lineJoin = ctx.lineCap = 'round';
    if (full) { ctx.fillStyle = th.ground; ctx.fillRect(0, 0, w, h); line(T.px, T.pz, true, T.lim * 2 * s, th.sh); for (const q of T.cuts) line(q.px, q.pz, false, (q.hw + 1) * 2 * s, th.sh); }
    for (const q of T.cuts) line(q.px, q.pz, false, full ? q.hw * 2 * s : 2.2, full ? (q.dirt ? th.dirt : th.road) : 'rgba(246,226,168,.45)');
    line(T.px, T.pz, true, full ? T.hw * 2 * s : 4.6, full ? th.road : 'rgba(255,255,255,.2)'); if (!full) line(T.px, T.pz, true, 2.2, '#ffe08a');
    const [sx, sy] = f(T.px[0], T.pz[0]); ctx.fillStyle = '#fff'; ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5);
    if (!full) return;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '14px sans-serif';
    for (const p of T.pads) { const [x, y] = f(p.x, p.z); ctx.fillText('⏩', x, y); } for (const j of T.jumps) { const [x, y] = f(T.px[j.i], T.pz[j.i]); ctx.fillText('🛫', x, y); }
    for (const b of T.boxes) { const [x, y] = f(b.x, b.z); ctx.fillText('🎁', x, y); } for (const m of T.mov) { const [x, y] = f(T.px[m.i], T.pz[m.i]); ctx.fillText(th.mov, x, y); }
    for (const p of T.pud) { const [x, y] = f(p.x, p.z); ctx.fillStyle = th.pud; ctx.beginPath(); ctx.arc(x, y, p.r * s, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; for (let k = 0; k < 20; k++) { const i = Math.round(k / 20 * T.N) % T.N, [x, y] = f(T.px[i] - T.nx[i] * 14, T.pz[i] - T.nz[i] * 14); ctx.fillText((k / 20).toFixed(2), x, y); }
  }
  function katMini(G, el) {
    const cv = document.getElementById('katMap'); if (!cv) return; const W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), T = kat.T; if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); kat.mapBg = null; }
    if (!kat.mapBg || kat.mapBg.width !== cv.width) { const bg = (kat.mapBg = document.createElement('canvas')); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0); katMapDraw(b, T, W, H, false); }
    const ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(kat.mapBg, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { f } = katMapXY(T, W, H, 7), dot = (c, r, col, ring) => { const [x, y] = f(c.x, c.z); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = col; ctx.fill(); if (ring) { ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke(); } };
    for (const id of G.ids) { if (id === me.id) continue; const c = katOf(id); if (c) dot(c, 2.6, G.team ? KAT_TC[G.team[id]] : pcolor(id)); }
    if (kat.me) dot(kat.me, 3.8, G.team ? KAT_TC[G.team[me.id]] : '#ffe08a', 1);
  }
  // ── 画面 ──
  const katHop = t => Math.max(0, 15 * Math.sin(Math.PI * t / 3.2)); // 被吓飞的高度
  function katDraw(G, el, dt) {
    const cv = kat.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (kat.r3 && el > 1 && dt > 0) { kat.ema = kat.ema * 0.97 + dt * 0.03; if (kat.ema > KAT.SLOW) kat3Off(); } // 太卡（< 18 帧）就换 2D：顺比好看重要
    const foc = kat.me || katOf(kat.rk[0]) || { x: kat.T.px[0], z: kat.T.pz[0], va: 0, h: 0, y: 0, v: 0, bo: 0 };
    if (kat.camH == null) kat.camH = foc.va; kat.camH += katAd(foc.va, kat.camH) * Math.min(1, dt * (foc.dr ? 3.2 : 5.5));
    gfxMkGo(kat); let P; if (kat.r3) { P = kat3Draw(G, el, dt, W, H, foc); if (gfxWait(kat.r3)) P = kat2Draw(ctx, G, el, W, H, foc); else ctx.clearRect(0, 0, W, H); } else P = kat2Draw(ctx, G, el, W, H, foc);
    if (P) katOverlay(ctx, G, P, W, H, foc, el); if (P && kat.r3 && kat.r3.my) katMyPop(ctx, P, W, H);
  }
  const katMood = (c, now) => { const q = kat.md[c.id], rk = kat.rk.indexOf(c.id), n = kat.rk.length; return c.fin ? (rk < 3 ? 'happy' : 'ko') : c.sp > 0 || c.stk > now ? 'ko' : c.sn > 0 ? 'angry' : c.rt > 0 ? 'wow' : q && q[1] > now ? q[0] : c.bo > 0 || c.y > 0.5 ? 'happy' : c.sh > 0 ? 'smug' : rk === 0 ? 'happy' : rk === n - 1 && n > 2 ? 'scared' : 'focus'; };
  function katHead(c, now) { const m = katMood(c, now), k = c.id + m, H = kat.hd; if (!H[k]) { H[k] = new Image(); chxImgSoon(c.id, 64, m, u => { if (H[k]) H[k].src = u; }); } const im = H[k].complete && H[k].naturalWidth ? H[k] : H[c.id] || null; if (im) H[c.id] = im; return im; } // 头像照心情换；新的没画好先用旧的
  function katOverlay(ctx, G, P, W, H, foc, el) { // 别人的名字、冲刺的速度线
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const id of G.ids) {
      const c = katOf(id); if (!c || c === foc) continue; const p = P(c.x, (c.y || 0) + 2.5, c.z); if (!p || p.z > 1 || p.z < -1 || p.x < -40 || p.x > W + 40 || (kat.r3 && !gfxWait(kat.r3) && p.y > H * 0.62)) continue; const d = Math.hypot(c.x - foc.x, c.z - foc.z); if (d > 70) continue; /* 在我后面、贴着镜头没画出来的车：名字也不画 */
      const nm = pname(id), rk = kat.rk.indexOf(id) + 1, t = (rk ? rk + ' ' : '') + (nm.length > 6 ? nm.slice(0, 6) + '…' : nm); ctx.font = '700 11px sans-serif'; const w = ctx.measureText(t).width + 12, hd = d < 48 && katHead(c, performance.now()), bad = kat.foe === id;
      ctx.globalAlpha = d > 45 ? 0.5 : 0.9; ctx.fillStyle = 'rgba(11,9,8,.62)'; katRR(ctx, p.x - w / 2, p.y - 9, w, 17, 8); ctx.fill(); ctx.fillStyle = G.team ? KAT_TC[G.team[id]] : pcolor(id); ctx.fillRect(p.x - w / 2 + 3, p.y - 5, 3, 9); ctx.fillStyle = '#f3ece0'; ctx.fillText(t, p.x + 2, p.y); if (hd) { const z = clamp(40 - d * 0.45, 20, 34); ctx.drawImage(hd, p.x - z / 2, p.y - 9 - z, z, z); if (c.stk > performance.now()) { ctx.font = '18px sans-serif'; ctx.fillText('🤢', p.x + z / 2 + 6, p.y - 9 - z * 0.7); } } if (bad) { ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 2; katRR(ctx, p.x - w / 2, p.y - 9, w, 17, 8); ctx.stroke(); ctx.font = '700 11px sans-serif'; ctx.fillStyle = '#ff8a7a'; ctx.fillText('仇人', p.x, p.y + 15); } ctx.globalAlpha = 1;
    }
    const wind = foc.dw > 0.15 ? foc.dw / KAT.DRAFT : 0; if ((foc.bo > 0 || wind) && kat.r3) { ctx.strokeStyle = wind ? 'rgba(170,235,255,.8)' : foc.cb > 2 ? 'rgba(255,150,220,.7)' : 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; const cx = W / 2, cy = H * 0.45, R = Math.hypot(W, H) / 2; for (let k = 0; k < 14; k++) { const a = ((k * 2.399 + Math.floor(performance.now() / 50) * 1.7) % 6.283), r0 = R * (0.55 + ((k * 37) % 10) / 40), r1 = r0 + R * 0.22; ctx.globalAlpha = (0.25 + (k % 3) * 0.15) * (wind || 1); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke(); } ctx.globalAlpha = 1; }
  }
  // 2D 俯视（3D 载不到 / 手机太卡 / 3D 还没载好）：车头永远朝上
  function kat2Draw(ctx, G, el, W, H, foc) {
    const T = kat.T, th = KAT_TH[T.th], S2 = Math.min(W, H) / (katLand(W, H) ? 33 : 37), fxx = Math.sin(kat.camH), fz = Math.cos(kat.camH), rx = -fz, rz = fxx, ox = W / 2, oy = katLand(W, H) ? H * 0.74 : H * 0.66;
    const sk = kat.shake > 0 ? (Math.random() - 0.5) * 8 * kat.shake : 0, cx = foc.x, cz = foc.z, P = (x, y, z) => ({ x: ox + sk + S2 * ((x - cx) * rx + (z - cz) * rz), y: oy - S2 * ((x - cx) * fxx + (z - cz) * fz) - (y || 0) * S2 * 0.5, z: 0 });
    ctx.fillStyle = th.ground; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.transform(S2 * rx, -S2 * fxx, S2 * rz, -S2 * fz, ox + sk - S2 * (cx * rx + cz * rz), oy + S2 * (cx * fxx + cz * fz));
    ctx.lineJoin = ctx.lineCap = 'round';
    const path = (X, Z, closed) => { ctx.beginPath(); ctx.moveTo(X[0], Z[0]); for (let i = 1; i < X.length; i++) ctx.lineTo(X[i], Z[i]); if (closed) ctx.closePath(); }, stroke = (w, c) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); };
    path(T.px, T.pz, true); stroke(T.lim * 2 + 1.4, th.wall[0]); for (const q of T.cuts) { path(q.px, q.pz, false); stroke((q.hw + 1) * 2 + 1.2, th.wall[1]); }
    path(T.px, T.pz, true); stroke(T.lim * 2, th.sh); for (const q of T.cuts) { path(q.px, q.pz, false); stroke((q.hw + 1) * 2, th.sh); }
    path(T.px, T.pz, true); stroke(T.hw * 2 + 1.4, th.curb[1]); ctx.setLineDash([3, 3]); ctx.lineCap = 'butt'; stroke(T.hw * 2 + 1.4, th.curb[0]); ctx.setLineDash([]); ctx.lineCap = 'round';
    for (const q of T.cuts) { path(q.px, q.pz, false); stroke(q.hw * 2, q.dirt ? th.dirt : th.road); }
    path(T.px, T.pz, true); stroke(T.hw * 2, th.road); ctx.setLineDash([3, 5]); ctx.lineCap = 'butt'; stroke(0.35, th.line); ctx.setLineDash([]);
    const at = (i, f) => { ctx.save(); ctx.translate(T.px[i], T.pz[i]); ctx.rotate(Math.atan2(T.tz[i], T.tx[i])); f(); ctx.restore(); }; // 之后 x = 往前、y = 往右
    at(0, () => { for (let a = 0; a < 2; a++) for (let b = 0; b < 14; b++) { ctx.fillStyle = (a + b) % 2 ? '#111' : '#fff'; ctx.fillRect(a - 1, -T.hw + b * (T.hw / 7), 1, T.hw / 7); } });
    for (const j of T.jumps) at(j.i, () => { ctx.fillStyle = th.river; ctx.fillRect(4, -T.lim, 12, T.lim * 2); ctx.fillStyle = '#e9e2d0'; ctx.fillRect(-3.8, -T.hw, 4.4, T.hw * 2); ctx.fillStyle = '#e5484d'; for (let b = -2; b <= 2; b++) { ctx.beginPath(); ctx.moveTo(-3.2, b * 2.6 - 0.9); ctx.lineTo(-0.4, b * 2.6); ctx.lineTo(-3.2, b * 2.6 + 0.9); ctx.fill(); } });
    const ph = (performance.now() / 120) % 2;
    for (const p of T.pads) at(p.i, () => { ctx.fillStyle = '#ff9a2e'; ctx.fillRect(-2.6, p.lat - p.w, 5.2, p.w * 2); ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 0.5; for (let b = 0; b < 3; b++) { const x = -2.4 + ((b * 1.7 + ph) % 5); ctx.beginPath(); ctx.moveTo(x - 0.8, p.lat - p.w + 0.5); ctx.lineTo(x, p.lat); ctx.lineTo(x - 0.8, p.lat + p.w - 0.5); ctx.stroke(); } });
    for (const p of T.pud) { ctx.fillStyle = th.pud; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(p.x, p.z, p.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    for (const r of kat.rings) { ctx.strokeStyle = `rgba(255,240,170,${1 - r.t / 0.6})`; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(r.x, r.z, KAT.HORN_R * r.t / 0.6, 0, 7); ctx.stroke(); }
    ctx.restore();
    const em = (e, x, y, z, px) => { const p = P(x, y, z); if (p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H + 30) return; ctx.font = px + 'px sans-serif'; ctx.fillText(e, p.x, p.y); };
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const now = performance.now();
    T.boxes.forEach((b, i) => { if ((kat.boxT[i] || 0) <= now) em('🎁', b.x, 0, b.z, S2 * 2.4); });
    for (const m of T.mov) { const [mx, mz] = katMovAt(T, m, el), t = katScared(m, el); em(th.mov, mx, t ? katHop(t) : 0, mz, S2 * 3); }
    for (const s of kat.soaps) em('🧼', s.x, 0, s.z, S2 * 2);
    for (const f of kat.fly) { const a = katOf(f.a), b = katOf(f.b); if (a && b) { const k = f.t / 0.7; em('🐌', a.x + (b.x - a.x) * k, 3, a.z + (b.z - a.z) * k, S2 * 2.4); } }
    const cars = G.ids.map(id => katOf(id)).filter(Boolean).sort((a, b) => (a === foc) - (b === foc));
    for (const c of cars) {
      const p = P(c.x, c.y, c.z); if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) continue; const dx = Math.sin(c.h), dz = Math.cos(c.h), ang = Math.atan2(dx * rx + dz * rz, dx * fxx + dz * fz) + (c.spA || 0), k = 1.25 + (c.y || 0) * 0.1, w = 2 * S2 * k, l = 3.2 * S2 * k;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
      if (c.bo > 0) { ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.moveTo(-w * 0.3, l / 2); ctx.lineTo(0, l / 2 + l * (0.5 + Math.random() * 0.3)); ctx.lineTo(w * 0.3, l / 2); ctx.fill(); }
      ctx.fillStyle = '#17130f'; ctx.fillRect(-w / 2 - 2, -l * 0.36, w + 4, l * 0.2); ctx.fillRect(-w / 2 - 2, l * 0.18, w + 4, l * 0.2);
      ctx.fillStyle = G.team ? KAT_TC[G.team[c.id]] : pcolor(c.id); katRR(ctx, -w / 2, -l / 2, w, l, w * 0.3); ctx.fill(); if (c === kat.me) { ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-w * 0.32, -l * 0.44, w * 0.64, l * 0.14);
      ctx.restore();
      { const hd = katHead(c, now), z = S2 * 3; if (hd) ctx.drawImage(hd, p.x - z / 2, p.y - z * 0.62, z, z); else { ctx.font = Math.round(S2 * 2.3) + 'px sans-serif'; ctx.fillText(pchar(c.id) || '🙂', p.x, p.y); } if (c.sn > 0) { ctx.font = Math.round(S2 * 1.7) + 'px sans-serif'; ctx.fillText('🐌', p.x + z * 0.35, p.y - z * 0.4); } }
      if (c.sh > 0) { ctx.strokeStyle = 'rgba(160,230,255,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, l * 0.62, 0, 7); ctx.stroke(); }
      if (c.dr) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(p.x - Math.sin(ang) * l * 0.6, p.y + Math.cos(ang) * l * 0.6, S2 * 0.8, 0, 7); ctx.fill(); }
    }
    return P;
  }
  // ── 3D ──
  function kat3Off() { if (!kat || !kat.r3) return; try { kat.r3.renderer.dispose(); kat.r3.renderer.domElement.remove(); } catch {} katPeopleOff(); kat.r3 = null; kat.no3d = 1; fx.toast('手机有点卡，换成 2D 画面（比较顺）'); }
  function kat3Tex(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = 4; return t; }
  function kat3Merge(parts) { // 几个小零件拼成一个（一台车 / 一棵树只画一次，手机比较顺）。parts = [geometry, 颜色, [x,y,z], [rx,ry,rz], [sx,sy,sz]]
    const T3 = THREE, o = new T3.Object3D(); let n = 0;
    const gs = parts.map(([g, c, p, r, s]) => { const q = g.index ? g.toNonIndexed() : g.clone(); o.position.set(...(p || [0, 0, 0])); o.rotation.set(...(r || [0, 0, 0])); o.scale.set(...(s || [1, 1, 1])); o.updateMatrix(); q.applyMatrix4(o.matrix); n += q.attributes.position.count; return [q, new T3.Color(c)]; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let k = 0;
    for (const [q, c] of gs) { const cnt = q.attributes.position.count; pos.set(q.attributes.position.array, k * 3); nor.set(q.attributes.normal.array, k * 3); for (let i = 0; i < cnt; i++) { col[(k + i) * 3] = c.r; col[(k + i) * 3 + 1] = c.g; col[(k + i) * 3 + 2] = c.b; } k += cnt; q.dispose(); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.BufferAttribute(nor, 3)); g.setAttribute('color', new T3.BufferAttribute(col, 3)); return g;
  }
  function kat3Strip(X, Z, NX, NZ, o0, o1, y0, y1, closed, vs, skip) { // 沿着赛道的一条带子（路面 / 路肩 / 护栏）
    const T3 = THREE, n = X.length, m = closed ? n + 1 : n, pos = new Float32Array(m * 6), nor = new Float32Array(m * 6), uv = new Float32Array(m * 4), idx = [];
    for (let k = 0; k < m; k++) {
      const i = k % n; pos.set([X[i] + NX[i] * o0, y0, Z[i] + NZ[i] * o0, X[i] + NX[i] * o1, y1, Z[i] + NZ[i] * o1], k * 6); nor.set([0, 1, 0, 0, 1, 0], k * 6); uv.set([0, k * vs, 1, k * vs], k * 4);
      if (k < m - 1 && !(skip && (skip(i) || skip((i + 1) % n)))) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.BufferAttribute(nor, 3)); g.setAttribute('uv', new T3.BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  function kat3Init() { if (kat && !kat.r3 && !kat.mk3 && !kat.no3d && window.THREE) kat.mk3 = kat3InitG(); } // 场景一格做十几毫秒，做好才有 kat.r3；做的时候照旧画 2D
  function* kat3InitG() {
    const T3 = THREE, T = kat.T, th = KAT_TH[T.th]; let renderer;
    try { renderer = new T3.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch { kat.no3d = 1; return; } kat.mkR = renderer; yield;
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    const scene = new T3.Scene(); scene.background = new T3.Color(th.sky); scene.fog = new T3.Fog(th.fogc || th.sky, th.fog[0], th.fog[1]);
    const cam = new T3.PerspectiveCamera(70, 1, 0.5, 900); scene.add(cam);
    scene.add(new T3.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2])); const sun = new T3.DirectionalLight(th.sun[0], th.sun[1]); sun.position.set(-60, 90, 40); scene.add(sun);
    const L = c => new T3.MeshLambertMaterial({ color: c }), LV = () => new T3.MeshLambertMaterial({ vertexColors: true }), DS = T3.DoubleSide, obj = new T3.Object3D();
    const add = (g, m, x, y, z) => { const o = new T3.Mesh(g, m); if (x != null) o.position.set(x, y, z); scene.add(o); return o; };
    const inst = (geo, mat, list, f) => { if (!list.length) return null; const im = new T3.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => { obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.set(1, 1, 1); f(obj, q, i); obj.updateMatrix(); im.setMatrixAt(i, obj.matrix); }); scene.add(im); return im; };
    yield; // 地面
    const WO = 1.1, inCut = (x, z, m) => T.cuts.some(q => katCutNear(q, x, z)[1] < q.hw + m), my3 = T.th === 'my' || T.th === 'kl' ? yield* katMy3(scene, T, inCut, WO) : null; // 🇲🇾 老街甘榜、吉隆坡 KLCC：地、路、护栏、布景都在 my.js
    if (!my3) { const gnd = add(new T3.PlaneGeometry(1800, 1800), L(th.ground), 0, -0.2, 0); gnd.rotation.x = -Math.PI / 2; }
    if (T.th === 'bay') { const sea = add(new T3.RingGeometry(175, 900, 48), L(0x2f9bd1), 0, -0.1, 0); sea.rotation.x = -Math.PI / 2; }
    yield; // 路
    if (!my3) {
    const roadTex = kat3Tex(64, 128, (x, w, h) => { x.fillStyle = th.road; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; x.fillRect((i * 37) % w, (i * 53) % h, 2, 2); } x.fillStyle = th.line; x.fillRect(w / 2 - 1.5, 10, 3, 58); x.fillRect(2, 0, 2, h); x.fillRect(w - 4, 0, 2, h); }, 1);
    const curbTex = kat3Tex(8, 32, (x, w, h) => { x.fillStyle = th.curb[0]; x.fillRect(0, 0, w, h / 2); x.fillStyle = th.curb[1]; x.fillRect(0, h / 2, w, h / 2); }, 1); curbTex.magFilter = T3.NearestFilter;
    const wallTex = kat3Tex(8, 32, (x, w, h) => { x.fillStyle = th.wall[0]; x.fillRect(0, 0, w, h / 2); x.fillStyle = th.wall[1]; x.fillRect(0, h / 2, w, h / 2); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, 3, h); }, 1); wallTex.magFilter = T3.NearestFilter;
    const mat = (tex, o) => new T3.MeshLambertMaterial(Object.assign({ map: tex, side: DS }, o || {}));
    const wallSkip = sg => i => inCut(T.px[i] + T.nx[i] * (T.lim + WO) * sg, T.pz[i] + T.nz[i] * (T.lim + WO) * sg, 1.6);
    add(kat3Strip(T.px, T.pz, T.nx, T.nz, -T.lim - WO, T.lim + WO, 0.02, 0.02, true, 0, null), new T3.MeshLambertMaterial({ color: th.sh, side: DS }));
    for (const q of T.cuts) {
      add(kat3Strip(q.px, q.pz, q.nx, q.nz, -q.hw - 1 - WO, q.hw + 1 + WO, 0.06, 0.06, false, 0, null), new T3.MeshLambertMaterial({ color: q.dirt ? th.dirt : th.road, side: DS }));
      const far = sg => j => katDist(T, q.px[j] + q.nx[j] * (q.hw + 1 + WO) * sg, q.pz[j] + q.nz[j] * (q.hw + 1 + WO) * sg) < T.lim + WO + 0.3;
      for (const sg of [-1, 1]) add(kat3Strip(q.px, q.pz, q.nx, q.nz, (q.hw + 1 + WO) * sg, (q.hw + 1 + WO) * sg, 0, 1.0, false, 1 / 3, far(sg)), mat(wallTex));
    }
    add(kat3Strip(T.px, T.pz, T.nx, T.nz, -T.hw, T.hw, 0.1, 0.1, true, 1 / 6, null), mat(roadTex));
    for (const sg of [-1, 1]) { add(kat3Strip(T.px, T.pz, T.nx, T.nz, T.hw * sg, (T.hw + 0.9) * sg, 0.12, 0.16, true, 1 / 2, null), mat(curbTex)); add(kat3Strip(T.px, T.pz, T.nx, T.nz, (T.lim + WO) * sg, (T.lim + WO) * sg, 0, 1.0, true, 1 / 3, wallSkip(sg)), mat(wallTex)); }
    }
    const face = (o, i) => { o.rotation.y = Math.atan2(T.tx[i], T.tz[i]); }; // 物件的 +z 朝赛道前面
    yield; // 起跑线 + 拱门
    const chk = kat3Tex(64, 16, (x, w, h) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 2; b++) { x.fillStyle = (a + b) % 2 ? '#111' : '#fff'; x.fillRect(a * 8, b * 8, 8, 8); } });
    const sl = add(new T3.PlaneGeometry(T.hw * 2, 2), new T3.MeshBasicMaterial({ map: chk }), T.px[0], 0.15, T.pz[0]); sl.rotation.order = 'YXZ'; face(sl, 0); sl.rotation.x = -Math.PI / 2;
    if (!my3) {
    const arch = new T3.Mesh(kat3Merge([[new T3.BoxGeometry(0.7, 6.5, 0.7), th.wall[1], [-T.lim - 1.6, 3.25, 0]], [new T3.BoxGeometry(0.7, 6.5, 0.7), th.wall[1], [T.lim + 1.6, 3.25, 0]], [new T3.BoxGeometry(T.lim * 2 + 4, 1.5, 0.5), '#17130f', [0, 6.4, 0]], [new T3.BoxGeometry(T.lim * 2 + 4, 0.25, 0.6), '#d9b46a', [0, 5.6, 0]]]), LV()); arch.position.set(T.px[0], 0, T.pz[0]); face(arch, 0); scene.add(arch);
    const ban = add(new T3.PlaneGeometry(T.lim * 2, 1.2), new T3.MeshBasicMaterial({ map: chk, side: DS }), T.px[0] - T.tx[0] * 0.3, 6.5, T.pz[0] - T.tz[0] * 0.3); face(ban, 0);
    }
    yield; // 加速带
    const chev = kat3Tex(64, 64, (x, w, h) => { x.fillStyle = '#ff8a1f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff3c4'; x.lineWidth = 9; for (const y of [18, 50]) { x.beginPath(); x.moveTo(6, y + 12); x.lineTo(32, y - 12); x.lineTo(58, y + 12); x.stroke(); } }, 1);
    for (const p of T.pads) { const o = add(new T3.PlaneGeometry(p.w * 2, 5.2), new T3.MeshBasicMaterial({ map: chev }), p.x, 0.16, p.z); o.rotation.order = 'YXZ'; face(o, p.i); o.rotation.x = -Math.PI / 2; o.rotation.z = Math.PI; }
    yield; // 跳台 + 后面的小河 / 岩浆
    for (const j of T.jumps) {
      const i = j.i, r = new T3.Mesh(kat3Merge([[new T3.BoxGeometry(T.hw * 2, 0.16, 4.4), my3 ? '#b9804e' : '#e9e2d0', [0, 0.52, -1.6], [-0.24, 0, 0]], [new T3.BoxGeometry(T.hw * 2, 0.5, 0.3), '#e5484d', [0, 0.8, 0.55]]]), LV()); r.position.set(T.px[i], 0, T.pz[i]); face(r, i); scene.add(r);
      const X = [], Z = [], NX = [], NZ = []; for (let k = 2; k <= 8; k++) { const q = (i + k) % T.N; X.push(T.px[q]); Z.push(T.pz[q]); NX.push(T.nx[q]); NZ.push(T.nz[q]); }
      if (!my3) add(kat3Strip(X, Z, NX, NZ, -T.lim - 14, T.lim + 14, 0.13, 0.13, false, 0, null), new T3.MeshBasicMaterial({ color: th.river, side: DS, transparent: true, opacity: 0.92 }));
    }
    for (const p of T.pud) { const o = add(new T3.CircleGeometry(p.r, 18), new T3.MeshBasicMaterial({ color: th.pud, transparent: true, opacity: T.th === 'night' ? 0.8 : 0.75 }), p.x, 0.15, p.z); o.rotation.x = -Math.PI / 2; }
    yield; // 礼物盒
    const gift = kat3Tex(64, 64, (x, w, h) => { x.fillStyle = '#f2c14e'; x.fillRect(0, 0, w, h); x.fillStyle = '#e5484d'; x.fillRect(w / 2 - 7, 0, 14, h); x.fillRect(0, h / 2 - 7, w, 14); x.fillStyle = '#fff3c4'; x.font = '900 30px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', w / 2, h / 2 + 2); });
    const boxG = new T3.BoxGeometry(1.5, 1.5, 1.5), boxM = new T3.MeshLambertMaterial({ map: gift }), boxes = T.boxes.map(b => add(boxG, boxM, b.x, 1.3, b.z));
    yield; // 会动的障碍
    const movG = my3 ? my3.mov.geometry : T.th === 'bay' ? kat3Merge([[new T3.SphereGeometry(1, 10, 8), '#e2533b', [0, 0.75, 0], null, [1.25, 0.6, 0.95]], [new T3.SphereGeometry(0.42, 8, 6), '#f0694d', [-1.35, 1.0, 0.5]], [new T3.SphereGeometry(0.42, 8, 6), '#f0694d', [1.35, 1.0, 0.5]], [new T3.SphereGeometry(0.16, 6, 5), '#ffffff', [-0.35, 1.45, 0.55]], [new T3.SphereGeometry(0.16, 6, 5), '#ffffff', [0.35, 1.45, 0.55]], [new T3.BoxGeometry(2.9, 0.12, 0.2), '#b03a28', [0, 0.35, -0.3]], [new T3.BoxGeometry(2.9, 0.12, 0.2), '#b03a28', [0, 0.35, 0.3]]])
      : T.th === 'night' ? kat3Merge([[new T3.CylinderGeometry(1.05, 1.05, 2.2, 12), '#2bb3a6', null, [Math.PI / 2, 0, 0]], [new T3.CylinderGeometry(1.1, 1.1, 0.3, 12), '#ffd76a', [0, 0, 0.6], [Math.PI / 2, 0, 0]], [new T3.CylinderGeometry(1.1, 1.1, 0.3, 12), '#ffd76a', [0, 0, -0.6], [Math.PI / 2, 0, 0]]])
        : kat3Merge([[new T3.DodecahedronGeometry(1.35, 0), '#5a4038'], [new T3.DodecahedronGeometry(0.5, 0), '#ff7a1a', [0.9, 0.6, 0.3]], [new T3.DodecahedronGeometry(0.4, 0), '#ff9a3a', [-0.7, -0.8, 0.5]]]);
    const movs = T.mov.map(m => { const o = add(movG, my3 ? my3.mov.material : LV(), T.px[m.i], 1, T.pz[m.i]); o.rotation.order = 'YXZ'; face(o, m.i); return o; });
    yield; // 布景：每条赛道不一样（都摆在护栏外面）
    let sd = 7 + T.ti * 31; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, spots = (n, minD, maxD) => { const out = []; for (let k = 0; k < n * 12 && out.length < n; k++) { const x = T.box[0] - 40 + rnd() * (T.box[2] - T.box[0] + 80), z = T.box[1] - 40 + rnd() * (T.box[3] - T.box[1] + 80), d = katDist(T, x, z); if (d > T.lim + WO + minD && d < maxD && !inCut(x, z, 3)) out.push([x, z, rnd(), rnd()]); } return out; };
    if (my3) {} else if (T.th === 'bay') {
      inst(kat3Merge([[new T3.CylinderGeometry(0.22, 0.34, 5.4, 6), '#a9825a', [0, 2.7, 0], [0, 0, 0.08]], ...[0, 1, 2, 3, 4].map(k => [new T3.ConeGeometry(0.75, 3.4, 4), k % 2 ? '#3f9a46' : '#57b35a', [Math.cos(k * 1.257) * 1.5, 5.3, Math.sin(k * 1.257) * 1.5], [Math.sin(k * 1.257) * 1.25, 0, -Math.cos(k * 1.257) * 1.25]])]), LV(), spots(46, 2, 60), (o, [x, z, a, b]) => { o.position.set(x, 0, z); o.rotation.y = a * 6.28; o.scale.setScalar(0.85 + b * 0.6); });
      inst(kat3Merge([[new T3.CylinderGeometry(0.06, 0.06, 2.4, 5), '#f4f1e8', [0, 1.2, 0]], [new T3.ConeGeometry(1.7, 0.8, 8), '#e5484d', [0, 2.6, 0]], [new T3.ConeGeometry(1.72, 0.3, 8), '#f4f1e8', [0, 2.3, 0]]]), LV(), spots(14, 3, 40), (o, [x, z, a]) => { o.position.set(x, 0, z); o.rotation.y = a * 6.28; });
      inst(new T3.DodecahedronGeometry(1, 0), L(0x9a9488), spots(22, 2, 70), (o, [x, z, a, b]) => { o.position.set(x, 0.3, z); o.rotation.set(a * 6, b * 6, 0); o.scale.set(0.8 + b * 1.6, 0.6 + a * 0.9, 0.8 + a * 1.4); });
    } else if (T.th === 'night') {
      const win = kat3Tex(64, 128, (x, w, h) => { x.fillStyle = '#23213a'; x.fillRect(0, 0, w, h); for (let a = 0; a < 5; a++) for (let b = 0; b < 11; b++) { const r = (a * 7 + b * 13 + a * b) % 5; x.fillStyle = r < 2 ? '#ffd76a' : r === 2 ? '#7fe3ff' : '#2e2b48'; x.fillRect(5 + a * 12, 6 + b * 11, 7, 6); } }, 1);
      inst(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial({ map: win }), spots(44, 5, 85), (o, [x, z, a, b]) => { const h = 7 + b * 22; o.position.set(x, h / 2, z); o.scale.set(7 + a * 8, h, 7 + b * 8); o.rotation.y = Math.round(a * 4) * Math.PI / 2; });
      const lan = []; for (let i = 0; i < T.N; i += 7) for (const sg of [-1, 1]) lan.push([T.px[i] + T.nx[i] * (T.lim + 2.2) * sg, T.pz[i] + T.nz[i] * (T.lim + 2.2) * sg, i]);
      const lans = lan.filter(([x, z]) => !inCut(x, z, 2));
      inst(new T3.CylinderGeometry(0.07, 0.07, 3.6, 5), L(0x3b3558), lans, (o, [x, z]) => { o.position.set(x, 1.8, z); });
      inst(new T3.SphereGeometry(0.55, 8, 6), new T3.MeshBasicMaterial({ color: 0xff5a3c }), lans, (o, [x, z]) => { o.position.set(x, 3.7, z); o.scale.set(1, 1.15, 1); });
    } else {
      inst(new T3.ConeGeometry(1, 1, 5), L(0x4a3530), spots(50, 2, 75), (o, [x, z, a, b]) => { const h = 3 + b * 9; o.position.set(x, h / 2, z); o.scale.set(1.5 + a * 2.5, h, 1.5 + a * 2.5); o.rotation.y = a * 6; });
      inst(new T3.OctahedronGeometry(1, 0), new T3.MeshBasicMaterial({ color: 0xff8a2b }), spots(26, 2, 50), (o, [x, z, a, b]) => { o.position.set(x, 0.9 + b, z); o.scale.set(0.5 + a * 0.5, 1.2 + b * 1.4, 0.5 + a * 0.5); o.rotation.set(a, b * 6, a * 0.6); });
      inst(new T3.CircleGeometry(1, 14), new T3.MeshBasicMaterial({ color: 0xff6a1f }), spots(16, 4, 60), (o, [x, z, a, b]) => { o.position.set(x, 0.02, z); o.rotation.x = -Math.PI / 2; o.scale.set(3 + a * 6, 2 + b * 5, 1); });
    }
    let hs = 5 + T.ti; const hr = () => (hs = (hs * 16807) % 2147483647) / 2147483647, hills = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 6.283 + hr() * 0.3, d = 330 + hr() * 120; return [Math.cos(a) * d, Math.sin(a) * d, 40 + hr() * 60, 26 + hr() * 50]; });
    if (!my3) inst(new T3.ConeGeometry(1, 1, 6), new T3.MeshBasicMaterial({ color: T.th === 'bay' ? 0x7fb2c9 : T.th === 'night' ? 0x241f47 : 0x4a221a, fog: false }), hills, (o, [x, z, w, h]) => { o.position.set(x, h / 2 - 2, z); o.scale.set(w, h, w); });
    yield; // 特效：烟、喇叭圈、肥皂、蜗牛
    const dot = kat3Tex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
    const puffs = Array.from({ length: 14 }, () => { const sp = new T3.Sprite(new T3.SpriteMaterial({ map: dot, transparent: true, depthWrite: false })); sp.visible = false; scene.add(sp); return sp; });
    const rings = Array.from({ length: 2 }, () => { const o = add(new T3.RingGeometry(0.86, 1, 40), new T3.MeshBasicMaterial({ color: 0xfff0aa, transparent: true, side: DS, depthWrite: false }), 0, 0.3, 0); o.rotation.x = -Math.PI / 2; o.visible = false; return o; });
    const emo = e => kat3Tex(64, 64, (x, w) => { x.font = '50px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, w / 2, w / 2 + 4); });
    const snailT = emo('🐌'), snail = new T3.Sprite(new T3.SpriteMaterial({ map: snailT, transparent: true, depthWrite: false })); snail.scale.set(2, 2, 1); snail.visible = false; scene.add(snail);
    const soapG = kat3Merge([[new T3.BoxGeometry(1.5, 0.5, 1.0), '#ff9ec7', [0, 0.3, 0]], [new T3.SphereGeometry(0.35, 7, 6), '#ffffff', [0.3, 0.75, 0.1]], [new T3.SphereGeometry(0.24, 7, 6), '#e8f7ff', [-0.35, 0.7, -0.15]]]);
    renderer.jkSoft().domElement.className = 'kat3d';
    const R3 = { renderer, scene, cam, my: my3, cars: {}, boxes, movs, puffs, rings, snail, snailT, soapG, soaps: {}, chev, emo, LV, v: new T3.Vector3(), pi: 0, pt: 0, W: 0, H: 0, fov: 70 };
    kat.mkC = R3.cars; const G0 = katG(); for (const id of G0 ? G0.ids : []) { yield; const c = katOf(id); if (c) kat3Car(id, c, R3); } // 一格做一台车，开始那一下不会停
    kat.r3 = R3;
    const cv = $('#katCv'); if (cv) cv.insertBefore(renderer.domElement, cv.firstChild);
  }
  function kat3Car(id, c, R3) { // 原创的小车：三种车身轮流用，车手 = 玩家自己选的人物（一个人只画一次）
    const T3 = THREE, r3 = R3 || kat.r3, G = katG(), col = G && G.team ? KAT_TC[G.team[id]] : pcolor(id), dark = '#1b1917', kind = (c.slot || 0) % 3, B = (w, h, d) => new T3.BoxGeometry(w, h, d);
    const wheel = (x, z, r) => [new T3.CylinderGeometry(r, r, 0.42, 10), dark, [x, r, z], [0, 0, Math.PI / 2]], hub = (x, z, r) => [new T3.CylinderGeometry(r * 0.45, r * 0.45, 0.46, 5), '#d9b46a', [x, r, z], [0, 0, Math.PI / 2]];
    const parts = [wheel(-0.95, 0.95, 0.44), wheel(0.95, 0.95, 0.44), wheel(-0.98, -0.95, 0.5), wheel(0.98, -0.95, 0.5), hub(-1.0, 0.95, 0.44), hub(1.0, 0.95, 0.44), hub(-1.03, -0.95, 0.5), hub(1.03, -0.95, 0.5)];
    if (kind === 0) parts.push([B(1.5, 0.42, 2.7), col, [0, 0.62, 0]], [B(1.05, 0.3, 0.8), col, [0, 0.6, 1.6]], [B(0.9, 0.55, 0.22), dark, [0, 1.05, -0.75]], [B(1.9, 0.1, 0.5), '#f4f1e8', [0, 1.3, -1.35]], [B(0.1, 0.5, 0.1), dark, [-0.6, 1.05, -1.35]], [B(0.1, 0.5, 0.1), dark, [0.6, 1.05, -1.35]], [B(1.2, 0.08, 0.5), '#f4f1e8', [0, 0.85, 0.9]]);
    else if (kind === 1) parts.push([new T3.SphereGeometry(1, 12, 9), col, [0, 0.72, 0], null, [0.95, 0.5, 1.55]], [new T3.SphereGeometry(0.5, 10, 8), '#f4f1e8', [0, 0.78, 1.25], null, [1, 0.5, 0.8]], [B(0.9, 0.5, 0.22), dark, [0, 1.1, -0.8]], [new T3.ConeGeometry(0.3, 0.9, 6), '#f4f1e8', [0, 1.05, -1.55], [-1.2, 0, 0]]);
    else parts.push([B(1.6, 0.5, 2.9), col, [0, 0.68, 0]], [B(1.6, 0.6, 0.9), col, [0, 1.2, -1.0]], [B(1.3, 0.34, 0.5), '#f4f1e8', [0, 1.0, 1.25]], [B(0.9, 0.5, 0.2), dark, [0, 1.15, -0.45]], [B(1.75, 0.12, 0.3), dark, [0, 0.5, 1.55]]);
    const g = new T3.Group(), body = new T3.Mesh(kat3Merge(parts), r3.LV()); g.add(body);
    const a = chx3(id, { h: 2.25, even: true, ring: false, shadow: false, outline: false, lod: 1, fast: true }); a.g.position.set(0, 0.42, -0.2); a.set('drive'); g.add(a.g);
    const flame = new T3.Mesh(new T3.ConeGeometry(0.3, 1.5, 8), new T3.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: 0.9, depthWrite: false })); flame.rotation.x = -Math.PI / 2; flame.position.set(0, 0.62, -2.15); flame.visible = false; g.add(flame);
    const shield = new T3.Mesh(new T3.SphereGeometry(2.1, 14, 10), new T3.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.28, depthWrite: false })); shield.position.y = 0.9; shield.visible = false; g.add(shield);
    const sh = new T3.Mesh(new T3.CircleGeometry(1.5, 14), new T3.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })); sh.rotation.x = -Math.PI / 2; r3.scene.add(sh);
    g.rotation.order = 'YXZ'; r3.scene.add(g); return (r3.cars[id] = { g, body, a, flame, shield, sh });
  }
  function kat3Who(m, c, dt, now) { // 车上的人：转弯跟着歪、飞起来和冲线举手、被整就晕、脸照心情换
    const a = m.a, up = c.fin || c.y > 0.9 || c.rt > 0, an = c.fin && kat.rk.indexOf(c.id) > 2 ? 'cry' : up ? 'cheer' : 'drive', md = katMood(c, now); if (m.an !== an) { m.an = an; a.set(an); } if (m.md !== md) { m.md = md; a.face(md); }
    a.steer(clamp((c.st || 0) + (c.dr ? (c.dd || 0) * 0.5 : 0), -1, 1)); const t = c.sp > 0 ? now / 60 : 0, bo = c.bo > 0 ? -0.16 : c.sn > 0 ? 0.22 : 0; m.tb = (m.tb || 0) + (bo - (m.tb || 0)) * Math.min(1, dt * 9); a.g.rotation.set(m.tb, 0, t ? Math.sin(t) * 0.3 : 0); a.g.position.y = 0.42 + (t ? Math.abs(Math.sin(t * 0.7)) * 0.35 : 0); rcSee(a, m.g, kat.r3.cam, c.x, 1, c.z); a.tick(dt, m.foc);
  }
  function kat3Draw(G, el, dt, W, H, foc) {
    const r3 = kat.r3, T = kat.T, cam = r3.cam, now = performance.now(), land = katLand(W, H);
    if (r3.W !== W || r3.H !== H) { r3.W = W; r3.H = H; r3.renderer.setSize(W, H, false); cam.aspect = W / H; }
    const fov = katVfov(W, H) + (foc.bo > 0 ? 7 : 0); r3.fov += (fov - r3.fov) * Math.min(1, dt * 5); cam.fov = r3.fov; cam.updateProjectionMatrix();
    const fxx = Math.sin(kat.camH), fz = Math.cos(kat.camH), back = land ? 7.6 : 8.6, up = land ? 3.4 : 4.4, sk = kat.shake > 0 ? kat.shake * 0.5 : 0;
    const fin = !!(foc.fin && foc === kat.me); kat.oc = clamp((kat.oc || 0) + (fin ? dt * 0.8 : -dt * 3), 0, 1); const oc = kat.oc * kat.oc * (3 - 2 * kat.oc), oa = kat.camH + oc * (Math.PI - 0.55), bk = back + (6.4 - back) * oc, ah = (land ? 6 : 9) * (1 - oc); // 跑完了：镜头转到前面，看自己欢呼
    const fm = r3.cars[foc.id], side = (fm ? fm.lean || 0 : 0) * 2.2 * (1 - oc); // 甩尾：镜头往旁边滑一点，看得到车身
    cam.position.set(foc.x - Math.sin(oa) * bk + fz * side + (Math.random() - 0.5) * sk, up + (2.7 - up) * oc + (foc.y || 0) * 0.55 + (Math.random() - 0.5) * sk, foc.z - Math.cos(oa) * bk - fxx * side);
    cam.lookAt(foc.x + fxx * ah, (land ? 1.3 : 0.4) * (1 - oc) + 1.5 * oc + (foc.y || 0) * 0.5, foc.z + fz * ah);
    const live = new Set();
    for (const id of G.ids) {
      const c = katOf(id); if (!c) continue; live.add(id); const m = r3.cars[id] || kat3Car(id, c), g = m.g;
      g.position.set(c.x, (c.y || 0) + 0.1, c.z); const slip = c.dr ? (c.dd || 0) * -0.42 : 0; m.lean = (m.lean || 0) + (slip - (m.lean || 0)) * Math.min(1, dt * 8);
      g.rotation.y = c.h + m.lean + (c.spA || 0); g.rotation.z = (c.st || 0) * 0.07 + m.lean * 0.12; g.rotation.x = c.y > 0.05 ? -0.12 : 0;
      g.visible = c === foc || Math.hypot(c.x - cam.position.x, c.z - cam.position.z) > 3.2; // 贴在镜头上的车先不画（不然整个画面被挡住）
      m.body.visible = !(c.inv > 0 && c.sp <= 0 && !(c.rt > 0) && Math.floor(now / 90) % 2); // 刚被打完：闪一闪，暂时不会再中
      m.flame.visible = c.bo > 0; if (m.flame.visible) { const k = 0.8 + Math.random() * 0.5; m.flame.scale.set(c.rt > 0 ? k * 2 : k, k * (c.rt > 0 ? 2.6 : c.bk > 1.4 ? 1.5 : 1), c.rt > 0 ? k * 2 : k); m.flame.material.color.setHex(c.cb > 2 ? 0xff5ad0 : c.rt > 0 ? 0xff6a2a : 0xffb02e); }
      m.foc = c === foc; if (g.visible) kat3Who(m, c, dt, now);
      m.shield.visible = c.sh > 0; if (m.shield.visible) m.shield.material.opacity = c.sh < 2 && c === kat.me ? 0.12 + 0.2 * (Math.floor(now / 150) % 2) : 0.28;
      m.sh.position.set(c.x, 0.17, c.z); m.sh.scale.setScalar(1 / (1 + (c.y || 0) * 0.3));
      if ((c.dr || c.bo > 0 || c.sur) && c.y < 0.1 && c.v > 6 && now - (m.pf || 0) > 70) { m.pf = now; kat.puffs.push({ x: c.x - Math.sin(c.h) * 1.5 + (Math.random() - 0.5), z: c.z - Math.cos(c.h) * 1.5 + (Math.random() - 0.5), t: 0, k: c.bo > 0 ? 1 : c.dr ? (c.dc >= KAT.D2 ? 3 : c.dc >= KAT.D1 ? 2 : 0) : 4 }); if (kat.puffs.length > 14) kat.puffs.shift(); }
    }
    for (const id of Object.keys(r3.cars)) if (!live.has(id)) { r3.cars[id].a.dispose(); r3.scene.remove(r3.cars[id].g); r3.scene.remove(r3.cars[id].sh); delete r3.cars[id]; }
    for (const p of kat.puffs) p.t += dt; kat.puffs = kat.puffs.filter(p => p.t < 0.6);
    const PC = [0xffffff, 0xffb02e, 0xffc24a, 0xff5aa8, KAT_TH[T.th].dirt];
    r3.puffs.forEach((sp, i) => { const p = kat.puffs[i]; sp.visible = !!p; if (!p) return; sp.position.set(p.x, 0.5 + p.t * 1.5, p.z); const k = 1 + p.t * 4; sp.scale.set(k, k, 1); sp.material.opacity = 0.7 * (1 - p.t / 0.6); sp.material.color.set(PC[p.k]); });
    r3.boxes.forEach((o, i) => { o.visible = (kat.boxT[i] || 0) <= now; o.rotation.y = now / 600 + i; o.position.y = 1.3 + Math.sin(now / 350 + i) * 0.15; });
    r3.movs.forEach((o, i) => { const m = T.mov[i], [mx, mz, lat] = katMovAt(T, m, el); o.position.set(mx, T.th === 'bay' ? 0.1 + Math.abs(Math.sin(el * 9 + i)) * 0.12 : T.th === 'night' ? 1.15 : T.th === 'kl' ? 0.1 : 1.4, mz); if (T.th === 'kl') o.rotation.z = Math.sin(el * 11 + i) * 0.03; else if (T.th !== 'bay') o.rotation.z = -lat / 1.1; const t = katScared(m, el); if (t) { o.position.y += katHop(t); o.rotation.x = t * 9; } else o.rotation.x = 0; });
    r3.chev.offset.y = -((now / 400) % 1);
    r3.rings.forEach((o, i) => { const r = kat.rings[i]; o.visible = !!r; if (!r) return; const k = KAT.HORN_R * r.t / 0.6; o.position.set(r.x, 0.4, r.z); o.scale.set(k, k, 1); o.material.opacity = 1 - r.t / 0.6; });
    const seen = new Set(); for (const s of kat.soaps) { seen.add(s.n); let o = r3.soaps[s.n]; if (!o) { o = r3.soaps[s.n] = new THREE.Mesh(r3.soapG, r3.LV()); o.position.set(s.x, 0, s.z); o.rotation.y = s.x; r3.scene.add(o); } }
    for (const k of Object.keys(r3.soaps)) if (!seen.has(k)) { r3.scene.remove(r3.soaps[k]); delete r3.soaps[k]; }
    // 蜗牛：飞过去 → 趴在被黏住的车上
    const f = kat.fly[0], sl = G.ids.map(id => katOf(id)).find(c => c && c.sn > 0); r3.snail.visible = !!(f || sl);
    if (f) { const a = katOf(f.a), b = katOf(f.b); if (a && b) { const k = f.t / 0.7; r3.snail.position.set(a.x + (b.x - a.x) * k, 2.5 + Math.sin(k * Math.PI) * 4, a.z + (b.z - a.z) * k); } } else if (sl) r3.snail.position.set(sl.x, 3.1 + (sl.y || 0), sl.z);
    if (r3.my) katMyTick(G, el, foc);
    r3.renderer.render(r3.scene, cam);
    const v = r3.v; return (x, y, z) => { v.set(x, y, z).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; };
  }

  GAMES.kart = {
    icon: '🏎️', name: '漂移小车', sub: '3D 赛车：甩尾喷火、捡道具整人，3 圈定胜负', tags: ['动作', '对战'], color: '#c9562f', min: 1, max: 8, chips: false, full: true, fresh: 3,
    how: '大家一起跑 3 圈，先到终点的赢。车自己会加油，你只管转弯：按 ◀ ▶（⚙️ 可以换成拖方向盘，或开「🌀 倾斜手机转弯」）。转弯时按住 💨 甩尾，按越久喷越大，放手就喷火加速。撞到 🎁 礼物盒拿道具，按 🎁 用：🌶️ 辣椒冲一下、🫧 泡泡盾挡一次、🧼 肥皂丢在后面、🐌 蜗牛黏住最前面的对手、📢 大喇叭震旁边的人。落后很多会抽到 🚀 火箭：自动驾驶冲三秒，撞到谁谁飞。紧跟在别人后面会 🌬️ 借到风。倒数到 1 才按住 💨 = 起步喷火。踩橙色加速带会冲，跳台会飞；小心会动的障碍和水坑。每条赛道有一条近路，自己找。一个人也能玩（跟电脑比），不用网络。',
    defaults: { trk: 'rand', laps: 3, fill: 6, lv: 'mid', mode: 'ffa' }, teamOn: st => gopt(st, 'kart').mode === 'team',
    rdyExtra: katRdyHTML,
    settings(V) {
      const o = gopt(V, 'kart'), seg = (k, list, cur) => `<div class="seg">${list.map(([v, t]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-opt="kart:${k}:${v}">${t}</button>`).join('')}</div>`, tm = o.mode === 'team';
      return `<label>赛道</label>${seg('trk', [['rand', '🎲 随机'], ...KAT_TR.map((t, i) => [i, t.e + ' ' + t.n])], o.trk)}<label>几圈</label>${seg('laps', [[2, '2 圈'], [3, '3 圈'], [5, '5 圈']], o.laps)}<label>电脑补到几台车</label>${seg('fill', [[0, '不补'], [4, '4 台'], [6, '6 台'], [8, '8 台']], o.fill)}<label>电脑多厉害</label>${seg('lv', [['easy', '慢慢开'], ['mid', '普通'], ['hard', '很会开']], o.lv)}<label>玩法</label>${seg('mode', [['ffa', '👤 各跑各的'], ['team', '👥 红蓝组队']], o.mode)}<p class="hint">${tm ? '按「开始」后在准备画面选红队 / 蓝队。照名次拿分，全队加起来多的赢；道具打不到队友。' : '一个人也能玩：电脑在你的手机上跑，不用网络（飞机上也行）。'}</p><p class="hint">⚙️ 转弯方式（按钮 / 拖方向盘 / 🌀 倾斜手机）每台手机自己设：准备画面或游戏里右上角 ⚙️。</p>`;
    },
    start(st, ids) {
      ids = ids.slice(0, 8); const o = gopt(st, 'kart'), fill = [0, 4, 6, 8].includes(+o.fill) ? +o.fill : 6, laps = [2, 3, 5].includes(+o.laps) ? +o.laps : 3; let k = 0;
      const used = new Set(st.players.map(p => p.name)), bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); return id; };
      let team = null;
      if (o.mode === 'team') {
        let sides = null;
        try { const r = lobbyTeams(st, ids); if (Array.isArray(r) && r.length >= 2 && r[0].concat(r[1]).length === ids.length) sides = [r[0].slice(), r[1].slice()]; } catch {}
        if (!sides) { const hs = shuffle(ids); sides = [hs.filter((_, i) => i % 2 === 0), hs.filter((_, i) => i % 2 === 1)]; }
        while ((sides[0].length !== sides[1].length || !sides[1].length || sides[0].length + sides[1].length < fill) && sides[0].length + sides[1].length < 8) (sides[0].length <= sides[1].length ? sides[0] : sides[1]).push(bot()); // 电脑补到两边一样多
        team = {}; sides[0].forEach(id => (team[id] = 0)); sides[1].forEach(id => (team[id] = 1)); ids = []; for (let i = 0; i < Math.max(sides[0].length, sides[1].length); i++) { if (sides[0][i]) ids.push(sides[0][i]); if (sides[1][i]) ids.push(sides[1][i]); }
      } else { while (ids.length < Math.max(ids.length < 2 ? 2 : 0, fill) && ids.length < 8) ids.push(bot()); ids = shuffle(ids); } // 起跑位置随机
      const trk = o.trk === 'rand' || !KAT_TR[+o.trk] ? Math.floor(Math.random() * KAT_TR.length) : +o.trk;
      return { ids, seed: Math.floor(Math.random() * 1e9), trk, laps, lv: ['easy', 'mid', 'hard'].includes(o.lv) ? o.lv : 'mid', team, fin: {}, rank: [], pct: {}, ph: 'play', t0: Date.now() };
    },
    view: st => st.g, stop: katStop,
    onMsg(m) {
      if (!kat) return; const G = katG(); if (!G) return;
      if (m.t === 'katm' && m.id !== me.id && !kat.bots[m.id]) katNet(m);
      if (m.t === 'katu' && m.id !== me.id && !kat.bots[m.id]) katApply(m);
      if (m.t === 'kath' && m.id !== me.id && !kat.bots[m.id]) { katFeed(m); katSaw(m); if (m.n) { const s = kat.soaps.find(q => q.n === m.n); if (s) s.dead = 1; } const c = kat.pos[m.id]; if (c) { if (m.k === 'blk') c.sh = 0; else if (m.k === 'snail') c.sn = 1; else c.sp = 1; } }
      if (m.t === 'katb') kat.boxT[m.i] = performance.now() + KAT.BOX_T * 1000;
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', T = KAT_TR[g.trk] || KAT_TR[0];
      const tm = id => (g.team && g.team[id] != null ? `<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${KAT_TC[g.team[id]]};margin-right:4px"></i>` : '');
      const head = g.team ? (g.winT >= 0 ? `${KAT_TN[g.winT]} 赢了` : '平手') : g.rank && g.rank[0] ? (g.rank[0] === V.you ? '你拿到第一名！' : esc(pname(g.rank[0])) + ' 第一名') : '跑完了';
      const f0 = (g.fin || {})[(g.rank || [])[0]], f1 = (g.fin || {})[(g.rank || [])[1]], near = f0 && f1 && f1 - f0 < 600 ? `📸 只差 ${((f1 - f0) / 1000).toFixed(2)} 秒！ · ` : '';
      const end = done ? `<div class="endcard"><h3>🏁 ${head}</h3><p class="sub">${near}${T.e} ${T.n} · ${g.laps} 圈${g.team && g.tp ? ` · 🔴 ${g.tp[0]} 分 : ${g.tp[1]} 分 🔵` : ''}</p>${(g.rank || []).map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${tm(id)}${esc(pname(id))}${rcFunH(g, id)}</span><b>${(g.fin || {})[id] ? katTime(g.fin[id]) : `<small>没跑完 · ${(g.pct || {})[id] || 0}%</small>`}</b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="katAgain">再来一局</button><button class="btn" id="katLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const steer = katSet.ctl === 'wheel' ? '<div class="kat-wheel" id="katWheel"><b id="katKnob">🎡</b></div>' : '<button class="kat-b st" id="katL"><span>◀</span></button><button class="kat-b st" id="katR"><span>▶</span></button>';
      const pad = inG && !done ? `<div class="kat-pad" id="katPad"><div class="kat-steer" id="katSteer">${steer}<button class="kat-ctr" id="katCtr">🎯 回正</button></div><div class="kat-acts"><button class="kat-b it" id="katItem"><span id="katItemE">🎁</span><small id="katItemT">道具</small></button><button class="kat-b dr" id="katDrift"><span>💨</span><small>按住甩尾</small></button></div></div>` : '';
      const hud = `<div class="kat-hud"><div class="kat-pos kat-bx" id="katPos"><img id="katFace" alt=""><b id="katPosN">1</b><small id="katPosT">/${g.ids.length} 名</small></div><div class="kat-lap kat-bx" id="katLap"><b id="katLapN">第 1/${g.laps} 圈</b><span id="katTime">0:00.0</span></div><canvas class="kat-map" id="katMap"></canvas><div class="kat-feed" id="katFeed"></div><div class="kat-warn" id="katWarn"></div><div class="kat-msg" id="katMsg"></div>${inG && !done ? '<button class="kat-set" id="katSet" aria-label="设定">⚙️</button>' : ''}</div>`;
      const sheet = inG && !done ? `<div class="kat-sheet" id="katSheet"><div class="kat-sh"><h5>⚙️ 设定</h5><p>只存在这台手机，下次打开还在。</p>
<div class="kat-row"><span><b>转弯</b><small>车自己会加油，你只管转弯</small></span><div class="kat-two"><button data-katctl="btn">◀ ▶ 按钮</button><button data-katctl="wheel">🎡 拖方向盘</button></div></div>
<label class="kat-row"><span><b>🌀 倾斜手机转弯</b><small>把手机当方向盘左右歪；按钮照样可以用。回正：现在拿的角度 = 直走</small><i class="kat-ty" id="katTyMsg"></i></span><input type="checkbox" class="kat-sw" id="katOptTilt"></label>
<div class="kat-row"><span><b>倾斜的灵敏度</b><small id="katSensT">1.0 倍</small></span><input type="range" id="katOptSens" min="0.5" max="2" step="0.1" value="1"></div>
<div class="kat-bt2"><button class="btn" id="katCtr2">🎯 回正</button><button class="btn gold" id="katSetX">好了</button></div></div></div>` : '';
      return {
        html: `<div class="cv ${katSet.tilt ? 'tilt' : ''}" id="katCv">${hud}${pad}${sheet}${end}</div>`,
        bind() {
          const s = katSetup(V), cv = $('#katCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.msgH = null; s.feedDirty = 1; s.mapBg = null;
          on('katAgain', lobby.start); on('katLobby', lobby.toLobby);
          const I = s.in, hold = (id, dn) => { const b = document.getElementById(id); if (!b) return; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} b.dataset.pid = String(e.pointerId); b.classList.add('on'); dn(e.pointerId); }; b.oncontextmenu = e => e.preventDefault(); };
          hold('katL', pid => { I.l = 1; I.lp = pid; }); hold('katR', pid => { I.r = 1; I.rp = pid; }); hold('katDrift', pid => { I.d = 1; I.dp = pid; });
          if (I.l) { const b = $('#katL'); if (b) { b.classList.add('on'); b.dataset.pid = String(I.lp); } } if (I.r) { const b = $('#katR'); if (b) { b.classList.add('on'); b.dataset.pid = String(I.rp); } } if (I.d) { const b = $('#katDrift'); if (b) { b.classList.add('on'); b.dataset.pid = String(I.dp); } }
          const wh = $('#katWheel');
          if (wh) { const mv = e => { const dx = clamp((e.clientX - I.wx) / 52, -1, 1), kn = $('#katKnob'); I.wh = dx; if (kn) kn.style.transform = `translateX(${dx * 50}px) rotate(${dx * 70}deg)`; };
            wh.onpointerdown = e => { e.preventDefault(); try { wh.setPointerCapture(e.pointerId); } catch {} I.wp = e.pointerId; I.wx = e.clientX; wh.classList.add('on'); mv(e); }; wh.onpointermove = e => { if (I.wp === e.pointerId) mv(e); }; }
          const ib = $('#katItem'); if (ib) ib.onpointerdown = e => { e.preventDefault(); if (s.me) katUse(s.me); ib.classList.add('on'); setTimeout(() => ib.classList.remove('on'), 120); };
          // ⚙️ 设定
          const sh = $('#katSheet'), open = v => { s.sheet = v; if (sh) sh.classList.toggle('on', !!v); if (v) katSheetSync(); };
          const btn = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = e => { e.preventDefault(); sfx.tap(); f(); }; };
          btn('katSet', () => open(true)); btn('katSetX', () => open(false)); btn('katCtr', katRecenter); btn('katCtr2', () => { katRecenter(); fx.toast('回正了'); });
          if (sh) { sh.onclick = e => { if (e.target === sh) open(false); }; open(s.sheet); katSheetSync();
            const og = $('#katOptTilt'), os = $('#katOptSens');
            og.onclick = async () => { const ok = await katSetTilt(og.checked); og.checked = ok; katSheetSync(); };
            os.oninput = () => { katSetSave({ sens: +os.value }); katSheetSync(); }; }
          if (done && fx.once('katDone:' + g.seed)) { const won = g.team ? g.winT >= 0 && g.team[V.you] === g.winT : (g.rank || [])[0] === V.you; won ? (sfx.big(), fx.confetti()) : inG && (g.rank || []).indexOf(V.you) < 3 ? sfx.win() : sfx.lose(); }
        },
      };
    },
  };
