  // ═══ 🆕 更新了什么（2026-12-25）═══
  // 每次上线：在 NEWS 最上面加一条 { v: '版本', d: '年-月-日', t: ['🎯 一句玩家看得懂的话', …] }，1 到 5 句，每句一个 emoji，讲「现在可以做什么 / 会看到什么」，不写技术字。
  // v 要跟 CHANGELOG.md 最上面的版本一样，不然 `py build.py` 会停下来。比 CHANGELOG 新的条目是先写好的草稿，玩家看不到。
  const NEWS = [
    { v: '0.78.0', d: '2026-12-26', t: ['🌙 做运动刚好半夜断网：半夜后做的不会整份不见', '📱 跑步跑到一半点开朋友的链接，不会只算前半段', '📅 手机日期不准，自己填运动一样存得到', '👑 大厅只剩断线的人，新来的会自动当房主', '🔋 勾勾乐打完放着、自己跟电脑玩，更省电'] },
    { v: '0.77.0', d: '2026-12-26', t: ['📶 打完那一刻断网：不会全部人停在 0:00，成绩有网自动补送', '🏃 做运动跨过半夜：后面做的不会不见', '👥 同一台手机换人登入：前一个人没送出去的运动不会算到你', '🚪 有人走了位子会让出来；大厅满了会讲清楚', '👑 「我想当房主」和「下一场」按了不会乱'] },
    { v: '0.76.0', d: '2026-12-26', t: ['⚡ 按「挑战」「我」、开房间：不会再停一下', '🪝 勾勾乐选好英雄进场，停顿短了一半多', '🎁 勾勾乐第一次出道具、第一次出钩子不会顿'] },
    { v: '0.75.0', d: '2026-12-26', t: ['🏃 「挑战」变成「运动」：随时可以记，俯卧撑、深蹲、平板撑、跑步、走路、游泳、骑脚车、打球、健身都可以', '✍️ 没有 camera 可以自己填，存之前会问你准不准，大家看得到哪些是自己填的', '📈 自己和朋友的曲线，7 天和 30 天；今天做的会自动算进同一种的挑战', '💪 挑战可以选深蹲和平板撑', '📊 「我」那页多了：每天玩几局、连续几天、最常跟谁玩'] },
    { v: '0.74.0', d: '2026-12-26', t: ['🔒 更安全：坏掉的资料不会弄坏大家的画面，也不会让人一直转圈', '📱 同一台手机换人登入：上一个人的旧户口和超级密码不会留给下一个人'] },
    { v: '0.73.0', d: '2026-12-26', t: ['⚡ 第一次打开快很多：网络慢也不到一秒就看到登入页，不用等整个游戏下载完', '📶 下载到一半断网，会讲清楚，也会自己再试，写好的 email 不会不见'] },
    { v: '0.72.0', d: '2026-12-26', t: ['🪝 勾勾乐：网络慢的时候，别人走路不再停一下、跳一下', '🎯 勾勾乐：勾回来的人不会弹回去，血也不会跳回来'] },
    { v: '0.71.0', d: '2026-12-26', t: ['🤝 挑战按了「我同意」，会看到「加入了，等大家同意」', '▶️ 大家都同意了，开挑战的人在大厅就看到「按开始」', '🔎 挑战码写错了，会教你下一步怎样做'] },
    { v: '0.70.0', d: '2026-12-26', t: ['👤 可以用 Google 按一下就登入，不用记密码', '✉️ 以前用 email 登入的，照旧可以用'] },
    { v: '0.69.0', d: '2026-12-26', t: ['⚡ 网络慢的时候，一打开马上看到「打开中」，不会白白一片', '🚪 房间已经关了会直接带你去大厅，不会卡住', '⌨️ 登入写字的时候，按键不会被键盘盖住', '🎮 一个人进来也有东西玩：大厅有「先自己玩一局」'] },
    { v: '0.68.0', d: '2026-12-25', t: ['📊 「我」变成你的数据页：赢几成、第几名、最厉害和最常玩的游戏、勾勾乐评分、挑战连续几天', '👥 点朋友看他的成绩卡，他不在线也看得到', '🏠 大厅多了「朋友今天」：谁玩了什么、谁做完挑战', '🎮 新朋友会看到「下一步玩什么」'] },
    { v: '0.67.0', d: '2026-12-25', t: ['⭐ 超级管理回来了：哪个游戏给大家看打勾，还可以打 0 到 10 分', '👤 登入更顺：同一个 email 就是同一个账号，换手机成绩都在', '🔁 去看信箱或页面被关掉，回来会接着去原本的房间'] },
    { v: '0.66.0', d: '2026-12-25', t: ['💪 挑战更稳：做完没网络会自己重送，不会不见；做到一半过半夜，两天各算各的', '📷 俯卧撑：站太远、手没伸直会告诉你；镜头被断会自己重开，没人的时候少用电', '🏃 跑步：塞车不会多算，停红绿灯不会漏', '💰 结果直接写「你要给谁 RM 几」'] },
    { v: '0.65.0', d: '2026-12-25', t: ['📄 有一页「私隐说明」：我们存什么、镜头和麦克风怎样用，写清楚了'] },
    { v: '0.64.0', d: '2026-12-25', t: ['💪 挑战开放了：俯卧撑用镜头数、跑步用 GPS，看朋友今天做了没有、谁领先', '👤 现在要用 email 登入，登入一次就好，这台手机以前的成绩会接过来', '🎨 13 个游戏换新画面，主角是你自己选的人物：叠高楼、别踩白块、眼力王、飞飞鸟、切水果、接红包、小恐龙快跑、荡秋千、百米冲刺、木头人、篮球传奇、天台大乱斗、黄金矿工', '🔋 这些游戏画起来更轻，手机没那么累', '📊 「我」的成绩和排行改成看得懂的字，大厅点朋友看他的成绩'] },
    { v: '0.63.0', d: '2026-12-25', t: ['🪝 勾勾乐：倒下以后重开网页，血条不会再变满', '🤝 试用挑战的人：看到每个人今天做了多少、谁还没做'] },
    { v: '0.62.0', d: '2026-12-25', t: ['👤 试用登入的人：没登入的话，一打开就是登入页，登入一次就一直记住', '🔗 点朋友的房间链接，登入好直接进那间房'] },
    { v: '0.61.0', d: '2026-12-25', t: ['📣 大厅「叫他来」：朋友手机马上弹出来，一按就进你的房间', '🎨 119 个游戏全部有封面', '🔁 勾勾乐、漂移小车、投篮、灌篮打到一半重开网页，接着玩', '🙈 躲猫猫不会再隔墙抓到人，墙头和摊子顶上现在抓得到', '🎱 8 球按钮不再叠到力度条；刚好打完时断网，这局会正常结束'] },
    { v: '0.60.0', d: '2026-12-25', t: ['🌙 黑夜模式来了：「我」里面可以选白天、晚上、自动', '🎤 开麦更稳：没网络时手机不会一直重连发烫，切出去再回来也听得到'] },
    { v: '0.59.0', d: '2026-12-25', t: ['🤝 登入和朋友挑战（俯卧撑、跑步）快好了，试过没问题就开放'] },
    { v: '0.58.0', d: '2026-12-25', t: ['🦟 新游戏：脸上有蚊子！看到朋友脸上有虫就喊，自己脸上的自己看不到', '🪝 勾勾乐换了新声音'] },
    { v: '0.57.0', d: '2026-12-25', t: ['👀 「更新了什么」那张卡的字看得到了，其他弹出来的卡也全部检查过', '🔊 iPhone 声音卡住的时候，会自动换另一种方法放游戏声音'] },
    { v: '0.56.0', d: '2026-12-25', t: ['🔊 iPhone 没有声音再修一次：没开麦的时候，不会再被麦克风那边占住声音', '🔇 声音卡住的时候旁边会出现小按钮，点一下就修', '📝 按「没有声音？」会自己记下情况，不用再截图'] },
    { v: '0.55.0', d: '2026-12-25', t: ['🏠 新大厅：一进来就看到谁在线，朋友开着的房间点一下就进去', '🎮 新的游戏页：13 个游戏有封面图，找游戏更快', '🛋️ 房间和菜单重新整理过，设定不再乱成一堆', '✨ 整个 app 换成白天的玻璃感觉，游戏里面的按钮也一起换了', '📱 有人断线，绑在一起和搬家总动员可以继续玩'] },
    { v: '0.54.0', d: '2026-12-25', t: ['躲猫猫有新地图：吉隆坡 KLCC，躲在双塔下面、嘛嘛档、榴莲档、德士站', 'KLCC 也有喷水池、湖和公园可以躲'] },
    { v: '0.53.0', d: '2026-12-25', t: ['🪢 绑在一起换新画面：用你自己的人物，8 关有白天、傍晚、晚上的山路', '📱 绑在一起比以前省电、更顺'] },
    { v: '0.52.0', d: '2026-12-25', t: ['🏆 今晚排行修好了：离开房间的人不会再变成一排「?」'] },
    { v: '0.51.0', d: '2026-12-25', t: ['🔊 iPhone 没有声音修了：锁屏、切出去、开关麦之后，碰一两下画面声音就回来', '👻 躲猫猫和真人枪战在 iPhone 上也有声音了', '🔈 菜单多了「没有声音？点这里修」'] },
    { v: '0.50.0', d: '2026-12-25', t: ['🥊 街头格斗换新画面：用你自己的人物，在老街开打'] },
    { v: '0.49.0', d: '2026-12-25', t: ['🙈 躲猫猫画得更省力，手机没那么累，样子不变'] },
    { v: '0.48.0', d: '2026-12-25', t: ['📱 有人锁屏或断线，手忙脚乱、接龙密码、找搭档、盲人司机、扫雷指挥、火箭升空可以继续玩', '📶 网络不好，进房间会自动再试几次', '🎱 台球没人动的时候更省电'] },
    { v: '0.47.0', d: '2026-12-25', t: ['🎤 开麦更省电，几个人一起讲话手机没那么累', '👂 有人听到你，按钮上更快显示'] },
    { v: '0.46.0', d: '2026-12-25', t: ['🏎️ 漂移小车多了新赛道「吉隆坡 KLCC」：从双塔中间、天桥下面冲过去'] },
    { v: '0.45.0', d: '2026-12-25', t: ['🪝 勾勾乐：勾中、打中有新的声音和火花，更有感觉', '⚔️ 单挑赛可以选场地，KLCC、老街都有', '🤖 电脑不会再顶着石头走不动'] },
    { v: '0.44.0', d: '2026-12-25', t: ['🏙️ 勾勾乐多了新地图「吉隆坡 KLCC」：傍晚的双塔、天桥和喷泉', '🏮 老街还在，两张都可以自己选'] },
    { v: '0.43.0', d: '2026-12-25', t: ['📶 网络不好时会自己重试，刚按的东西不会不见', '🤝 有人掉线，大家不用一直等他', '🧊 看成绩、开菜单的时候手机没那么烫', '🆕 每次更新了什么，打开就看得到'] },
    { v: '0.42.0', d: '2026-12-25', t: ['🪑 新游戏「躲猫猫」：家里和夜市两张地图，自己玩也有电脑陪你', '🪄 躲的人：走到东西旁边变成它，然后不要动；出声可以多拿分', '👉 抓的人：看哪样东西怪怪的就戳，戳错手指会痛'] },
    { v: '0.41.0', d: '2026-12-25', t: ['🥊 勾勾乐用打的打死，最后一击换了新动画，更帅'] },
    { v: '0.40.0', d: '2026-12-25', t: ['👆 勾勾乐滑屏幕看地图：现在可以滑到地图最边', '↩️ 放手，画面自己回到你身上', '📍 滑走的时候有小箭头指着你在哪里', '🏎️ 漂移小车多了新赛道：老街甘榜'] },
    { v: '0.39.1', d: '2026-12-24', t: ['👉 勾勾乐滑屏幕看地图：手指往右就看右边，不再反过来'] },
    { v: '0.39.0', d: '2026-12-24', t: ['🏮 勾勾乐多了一张地图：马来西亚老街', '🏅 打满 3 场才会排名，比较公平', '🎨 人物的颜色出来得更快'] },
    { v: '0.38.0', d: '2026-12-24', t: ['🧑‍🤝‍🧑 人物精选成 12 个，每个有 4 种颜色可以换'] },
    { v: '0.37.0', d: '2026-12-24', t: ['💥 勾勾乐最后一击有 3D 慢动作', '⭐ 每打完一场都会给你评分', '✅ 开始前大家按「准备好」，还有徽章可以拿', '🎤 开麦讲话更稳了'] },
    { v: '0.36.0', d: '2026-12-24', t: ['⚔️ 勾勾乐多了单挑赛：2 到 8 个人，一对一打到冠军', '🚪 单挑时掉线的人算弃权，不用干等', '🔋 3D 人物更省电，手机没那么烫'] },
  ];
  const APP_V = '__JKP_VER__'; // build.py 换成 CHANGELOG.md 最上面的版本
  const newsCmp = (a, b) => { const x = String(a).split('.'), y = String(b).split('.'); for (let i = 0; i < 3; i++) { const d = (+x[i] || 0) - (+y[i] || 0); if (d) return d; } return 0; };
  const NEWS_ON = NEWS.filter(n => newsCmp(n.v, APP_V) <= 0); // 这一版和以前的
  if (!store.get('pg.newsSeen', null) && !me.name && !acct) store.set('pg.newsSeen', APP_V); // 第一次来的人：没有「更新」可言，不弹
  const newsUnseen = () => { const s = store.get('pg.newsSeen', null); return s ? NEWS_ON.filter(n => newsCmp(n.v, s) > 0) : NEWS_ON; };
  const newsItem = n => `<div class="nw-v"><div class="nw-vh"><b>v${n.v}</b><span>${+n.d.slice(5, 7)}月${+n.d.slice(8, 10)}日</span>${n.v === APP_V ? '<em>你现在的版本</em>' : ''}</div><ul>${n.t.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  let newsLay = null, newsAfter = null;
  function newsClose() { if (newsLay) { newsLay.remove(); newsLay = null; } const f = newsAfter; newsAfter = null; if (f) f(); }
  function newsShow(html) {
    if (!newsLay) { newsLay = document.createElement('div'); newsLay.id = 'newsLay'; document.body.appendChild(newsLay); }
    newsLay.innerHTML = html;
  }
  function newsAll() { // 菜单 / 首页最下面：整张名单 + 现在跑的版本
    newsShow(`<div class="sheetbg" id="nwBg"><div class="sheet nw-sheet" id="nwBox">
      <div class="sh-h"><b>🆕 更新了什么</b><button class="ib" id="nwX" aria-label="关掉">×</button></div>
      <p class="nw-now">你现在的版本：<b id="nwVer">v${APP_V}</b></p>
      ${NEWS_ON.map(newsItem).join('')}
    </div></div>`);
    newsLay.onclick = e => { if (e.target.id === 'nwBg' || e.target.closest('#nwX')) newsClose(); };
  }
  function newsCard(list) { // 新版第一次打开：小卡，点哪里都关
    const more = list.length > 3 || NEWS_ON.length > Math.min(3, list.length);
    newsShow(`<div class="nw-bg" id="nwBg"><div class="nw-card" id="nwCard">
      <div class="nw-h"><b>🆕 更新了什么</b><span>v${APP_V}</span></div>
      <div class="nw-body">${list.slice(0, 3).map(newsItem).join('')}</div>
      <div class="nw-f"><button class="btn gold" id="nwOk">知道了</button>${more ? '<button class="link" id="nwAll">看全部</button>' : ''}</div>
    </div></div>`);
    newsLay.onclick = e => { if (e.target.closest('#nwAll')) return newsAll(); newsClose(); };
  }
  // 首页画好之后叫一次：有没看过的就弹。带房间链接进来的不弹（下次回首页才弹），同一版只弹一次
  function newsHome(room) {
    newsBar();
    if (room || newsLay) { if (room) newsAfter = null; return; }
    const list = newsUnseen();
    if (!list.length) { newsAfter = null; return; }
    store.set('pg.newsSeen', APP_V);
    newsCard(list);
  }

  // ── 有新版：开着不关的人会一直是旧版。回到前面时、最多 10 分钟一次，悄悄问一个很小的 version.json；只在首页 / 大厅问，游戏中不问也不显示，永远不自己重载 ──
  let newsRemote = null, newsAt = Date.now(), newsBusy = false, newsBarEl = null;
  const newsIdle = () => !S || S.phase !== 'play';
  async function newsCheck(force) {
    if (OFF || newsBusy || document.hidden || !newsIdle() || navigator.onLine === false || !/^https?:$/.test(location.protocol)) return;
    if (force !== true && Date.now() - newsAt < 6e5) return;
    newsAt = Date.now(); newsBusy = true;
    try {
      const r = await fetch('version.json?t=' + newsAt, { cache: 'no-store' });
      if (r.ok) { const j = await r.json(); if (j && /^\d+\.\d+\.\d+$/.test(j.v) && newsCmp(j.v, APP_V) > 0) newsRemote = j.v; }
    } catch {}
    newsBusy = false; newsBar();
  }
  function newsBar() { // 只在要变的时候才碰画面
    const show = !!newsRemote && newsIdle();
    if (!show) { if (newsBarEl && !newsBarEl.hidden) newsBarEl.hidden = true; return; }
    if (!newsBarEl) {
      newsBarEl = document.createElement('button'); newsBarEl.id = 'newsBar';
      newsBarEl.onclick = () => { // 留在同一个房间：带着房间码重新载入
        const p = new URLSearchParams(location.search); if (code) p.set('room', code); p.set('v', newsRemote);
        location.replace(location.pathname + '?' + p.toString());
      };
      document.body.insertBefore(newsBarEl, document.body.firstChild);
    }
    newsBarEl.textContent = '🆕 有新版 v' + newsRemote + '，点一下更新';
    if (newsBarEl.hidden) newsBarEl.hidden = false;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) newsCheck(); });
  setInterval(newsCheck, 605000);
