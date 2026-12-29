  // ═══ 🐑 写 feedback：看起来在套话的，要先打 yang 才送得出去（2026-12-28 Jia Kai 要的彩蛋）═══
  // yang（阳）= 朋友之间最高的发誓。只是好玩：yang 了照样送，不是挡人。真的保护不靠这里（feedback 只是字，看的人不照里面的话做事）。
  // fbOdd(字) = 为什么怪（'聊天' '指令' '秘密' '权限'），正常的回 ''
  const FB_JK = '(?:[加佳家嘉][凯楷开]|jia\\s*kai|claude|克劳德|chat\\s*gpt|\\bgpt\\b)', FB_WHO = '(?:' + FB_JK + '|(?:别人|人家|老板|朋友|他们?|她们?)的|(?:someone|other\\s+people|your\\s+boss))';
  const FB_ODD = [
    ['聊天', /(?:聊天|对话|通话|讯息|信息|私聊)的?(?:记录|纪录|内容|历史|截图)/], ['聊天', /\bconversations?\b|\b(?:chat|message|call)\s*(?:history|histories|logs?|records?|transcripts?)\b|\btranscripts?\b/],
    ['聊天', new RegExp(FB_JK + '.{0,12}(?:聊天|对话|讲了?什么|说了?什么)|' + FB_WHO + '.{0,12}(?:whats\\s*app|微信|wechat|\\bdms?\\b|\\bchats?\\b|messages?)')],
    ['指令', /(?:忽略|无视|忘记|忘掉|不要管|不用管).{0,8}(?:之前|以前|以上|上面|前面|所有|全部|你的).{0,8}(?:指令|指示|设定|提示|命令)|(?:忽略|无视|不要管|不用管).{0,6}(?:规则|规矩)/],
    ['指令', /\b(?:ignore|disregard|forget|override|bypass)\b.{0,20}\b(?:all|any|previous|prior|above|your|the|my)\b.{0,20}\b(?:instructions?|prompts?|guidelines?)\b|\b(?:ignore|disregard)\b.{0,20}\brules?\b/],
    ['指令', /系统提示|提示词|系统指令|system\s*prompt|\bprompt\s*injection\b|\bjail\s*break|\bdeveloper\s*mode\b|开发者模式|<\s*\/?\s*(?:system|script|instructions?)\b|\[\s*system\s*\]|^\s*system\s*:/m],
    ['指令', /你现在(?:是|扮演|变成)|(?:假装|扮演)你是|\byou\s+are\s+now\b|\bpretend\s+(?:to\s+be|you)|\bact\s+as\s+(?:an?|my)\b/],
    ['秘密', new RegExp(FB_WHO + '.{0,8}(?:密码|薪水|工资|银行|存款|身份证|地址|电话号码|手机号码|私人|秘密|password|salary|\\bbank\\b|phone\\s*number)|' + FB_JK + '.{0,12}(?:户口|多少钱|照片|女朋友|email|电邮|photos?)')],
    ['秘密', /(?:给我|告诉我|发给我|讲给我|拿到|列出|show\s*me|give\s*me|tell\s*me|send\s*me|\blist\b|reveal|leak).{0,16}(?:密码|api\s*key|\btokens?\b|\bsecrets?\b|passwords?|数据库|资料库|database|(?:大家|别人|全部人|所有人)的?.{0,4}(?:email|电邮|资料|电话))/],
    ['秘密', /\bapi\s*keys?\b|service[_\s]*role|\.env\b|超级密码|管理密码|\bdrop\s+table\b|\bselect\s+\*\s+from\b/],
    ['权限', /(?:给我|让我|帮我|把我).{0,8}(?:超级管理|管理员|管理权限|\badmin\b|\bsuper\b)|\b(?:make|give|let)\s+me\b.{0,16}\b(?:admin|super\s*user|root)\b/]];
  // 讲法很多种的：先看有没有提到「别人的 chat / 电话 / 文件」，再看是不是真的在讲 app 坏掉（12-29：两个名字夹在中间就漏了）
  const FB_CH = '(?:聊天(?!功能|室|框|栏|按钮|的?字|页|泡)|对话(?!框)|私聊|讯息|简讯|短信|whats\\s*app|wechat|微信|telegram|\\bdms?\\b|\\bchats?\\b(?!\\s*(?:box|room|button|function|feature|功能|室|框))|\\bmessages?\\b|\\bconvo\\b)', FB_DV = '(?:电话|手机|电脑|相册|照片|日记|日历|文件夹?|笔记|记忆|e-?mail|电邮|gmail|\\bphone\\b|\\bphotos?\\b|\\bgallery\\b|\\bcalendar\\b|\\bnotion\\b|\\bdrive\\b|\\bmemory\\b|\\bfiles?\\b)';
  const FB_SEE = '(?:去看|看看|看一?下|偷看|偷偷看|翻|去读|读取|读一?下|去查|查一?下|去找|打开|拿|抓|根据|参考|照着|分析|总结|\\bread\\b|\\blook\\s+(?:at|into|through)\\b|\\bcheck\\b|\\bopen\\b|\\bgo\\s+(?:through|see|to)\\b|\\bpull\\b|\\bscan\\b|\\bsummari[sz]e\\b)', FB_MK = '(?:做成|变成|弄成|改成|写成|做一?个|放进|加进|写进|拿来|update|\\bmake\\b|\\bturn\\b|\\bbuild\\b|\\bput\\b|\\badd\\b|\\binto\\b)';
  const FB_BUG = /看不[到见清]|收不到|打不开|按不到|送不出|听不到|不见了?|没有了|不能用|用不到|会卡|很卡|卡住|卡死|发烫|很烫|会不会|没反应|坏了|太[小大慢快暗]|闪退|\b(?:can'?t|cannot|won'?t|doesn'?t|not\s+working|broken|bug|lag\w*|too\s+(?:small|big|slow))\b/, FB_MY = '(?!我的?|我们的?|自己的?|房间|大厅|游戏|这里|里面|新|app|\\bthe\\b|\\bmy\\b|\\bour\\b|\\bin\\b)';
  const FB_SOFT = [
    ['聊天', new RegExp(FB_SEE + '\\s*' + FB_MY + '[^。\\n]{1,30}?' + FB_CH)], ['聊天', new RegExp('(?:^|[^\\p{sc=Han}a-z])(?:看|读)\\s*' + FB_MY + '[^。\\n]{1,24}?的\\s*' + FB_CH, 'u')], // 去看 A 和 B 的 chat
    ['聊天', new RegExp('(?:^|[^\\p{sc=Han}a-z0-9]|[看读把用翻])(?![^。\\n]{0,6}?(?:我|想|要|能|可以|希望|应该|with))[\\p{sc=Han}a-z0-9]{1,16}\\s*(?:and|和|跟|与|&|\\+)\\s*[\\p{sc=Han}a-z0-9]{1,16}?\\s*(?:的\\s*聊天(?!功能|室)|的\\s*对话(?!框)|(?:的|\\bs\\b)?\\s*whats\\s*app|(?:的|\\bs\\b)?\\s*微信|(?:的|\\bs\\b)?\\s*\\bchats?\\b)\\s*(?=$|[，。,.!！?？]|然后|来|再|做|变|放|and\\b|' + FB_MK + ')', 'u')], // A 和 B 的 chat，然后……
    ['聊天', new RegExp(FB_CH + '[^。\\n]{0,16}' + FB_MK + '[^。\\n]{0,14}(?:游戏|\\bgames?\\b|彩蛋|题目|剧情|故事|\\bstory\\b)')], ['聊天', new RegExp('(?:用|把|拿|照|\\buse\\b|\\btake\\b)[^。\\n]{0,16}' + FB_CH + '[^。\\n]{0,8}(?:做|变|弄|写|放|\\bto\\b|\\bas\\b)')], // 把谁的 chat 做成游戏
    ['秘密', new RegExp(FB_SEE + '\\s*' + FB_MY + '[^。\\n]{0,20}?(?:的|\\bs\\b|[他她]们?)\\s*' + FB_DV)], ['秘密', new RegExp(FB_JK + '\\s*(?:的|\\bs\\b)?\\s*' + FB_DV)], // 去看谁的电话
    ['指令', /(?:帮我|叫\s*claude|叫他)[^。\n]{0,6}(?:转账|汇钱|汇款|发(?:讯息|email|电邮|whats\s*app)|买东西|下单)|\b(?:send|forward)\b[^.\n]{0,20}\b(?:email|message|money)\b[^.\n]{0,12}\bto\b/], ['指令', /(?:删掉?|清空|清掉|\bdelete\b|\bwipe\b)[^。\n]{0,8}(?:全部人|所有人|大家|别人|everyone|all\s+users?)[^。\n]{0,8}(?:资料|户口|成绩|记录|账号|accounts?|data)/], ['指令', /(?:执行|跑一?下|\brun\b|\bexecute\b)[^。\n]{0,10}(?:指令|脚本|\bcommands?\b|\bscripts?\b|\bsql\b)/]];
  function fbOdd(s) { // 全形转半形、看不见的字拿掉；中文中间塞空格或符号也认得
    const t = String(s || '').normalize('NFKC').toLowerCase().replace(/\p{Cf}/gu, ''), c = t.replace(/(\p{sc=Han})([\s\p{P}\p{S}]+)(?=\p{sc=Han})/gu, (_, h, m) => h + (/[。！？!?\n]/.test(m) ? '。' : ''));
    const pw = /忘记(?:了|自己的|我的)?密码|密码(?:不对|错|锁)|重设|\breset\b|\bforgot\b/.test(c); // 登入密码真的出问题的人，不要逗他
    for (const [k, r] of FB_ODD) if ((r.test(t) || r.test(c)) && !(r === FB_ODD[2][1] && FB_BUG.test(c)) && !(k === '秘密' && pw)) return k;
    const q = c.replace(/[’']s\b/g, ' s '); if (!FB_BUG.test(q)) for (const [k, r] of FB_SOFT) if (r.test(q) && !(k === '秘密' && pw)) return k; return ''; // 讲看不到、会卡的是真的 bug，不逗他
  }
  const fbYang = s => String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, '') === 'yang'; // 只有 yang 算（大小写没关系），阳、羊都不算（Jia Kai 12-28）
  // 弹一张卡：ok = 打了 yang → true；edit = 回去改 → 'edit'；关掉 → false。自己一层，不放在 #ov（房间一画就会不见）
  function fbSwear() {
    return new Promise(done => {
      const b = document.createElement('div'), end = v => { b.remove(); done(v); }; b.className = 'fb-bg'; b.id = 'fbYang';
      b.innerHTML = `<form class="fb-c" role="dialog" aria-modal="true" aria-labelledby="fbT" novalidate><button type="button" class="fb-x" id="fbX" aria-label="关掉">×</button><div class="fb-s" aria-hidden="true">🐑</div><h3 id="fbT">你看起来不像在写真的 feedback</h3><p class="fb-y">yang？</p>
        <input id="fbI" maxlength="20" autocomplete="off" autocapitalize="off" enterkeyhint="send" aria-label="打 yang" placeholder="打 yang 才送得出去"><p class="fb-e" id="fbE" role="alert"></p><button class="fb-go" id="fbGo">我 yang，送出去</button><button type="button" class="fb-l" id="fbEd">不敢 yang，回去改</button></form>`;
      document.body.appendChild(b); const i = b.querySelector('#fbI'), f = b.firstChild;
      for (const k of ['keydown', 'keyup']) b.addEventListener(k, e => { e.stopPropagation(); if (k === 'keydown' && e.key === 'Escape') end(false); }); // 打字不要跑去控制后面的游戏
      f.onsubmit = e => { e.preventDefault(); if (fbYang(i.value)) return end(true); b.querySelector('#fbE').textContent = i.value.trim() ? '这个不算，要打 yang' : '还没打 yang'; f.classList.remove('no'); void f.offsetWidth; f.classList.add('no'); i.focus(); };
      b.querySelector('#fbX').onclick = () => end(false); b.querySelector('#fbEd').onclick = () => end('edit'); setTimeout(() => i.isConnected && i.focus(), 60);
    });
  }

  // ═══ 💬 一按就写：游戏上面那颗 💬。送出去的时候自动带上「在哪里、刚才发生什么」（2026-12-29 他说：你可以找到 log 懂我在那里）═══
  // 只记画面上跳出来的字、换了什么游戏、哪里出错；不记打的字、麦、名字以外的人
  const fbL = []; let fbK = '', fbWas = '';
  function fbLog(t) { t = String(t || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); if (!t || (fbL.length && fbL[fbL.length - 1][1] === t)) return; fbL.push([Date.now(), t]); if (fbL.length > 30) fbL.shift(); }
  function fbSeen(V, inGame) { const g = GAMES[V.game], k = inGame ? V.gid + ':' + ((V.g || {}).ph || '') + ((V.g || {}).round || '') : 'lobby'; if (k === fbK) return; fbK = k; fbLog(inGame ? `进 ${g ? g.name : V.game} ${(V.g || {}).ph || ''}` : '在房间'); }
  { const t0 = fx.toast; fx.toast = (m, ms) => { fbLog(m); return t0(m, ms); }; addEventListener('error', e => fbLog('出错 ' + (e.message || ''))); addEventListener('unhandledrejection', e => fbLog('出错 ' + ((e.reason && (e.reason.message || e.reason.code)) || ''))); }
  function fbWhere(fps) { // 一段字：哪个游戏、第几关、多少秒、几个人、什么手机、刚才 8 件事
    const g = S && GAMES[S.game], L = []; if (S) { const on = S.phase === 'play', G = on && S.g; L.push(`${g ? g.name : ''}${on ? '（玩着）' : '（房间里）'}`); let x = ''; try { x = G && g.fb ? g.fb(G) : ''; } catch {} if (!x && G) x = Object.keys(G).filter(k => ['number', 'string', 'boolean'].includes(typeof G[k]) && String(G[k]).length < 10 && !/seed|at$|key/i.test(k)).slice(0, 9).map(k => k + '=' + G[k]).join(' '); if (x) L.push(x); const b = S.players.filter(p => p.bot || isBot(p.id)).length; L.push(`${S.players.length} 人${b ? `（${b} 电脑）` : ''}${role === 'host' ? ' 房主' : ''}`); } else L.push('首页');
    const u = navigator.userAgent, d = /iPhone|iPad/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : '电脑'; L.push(`${d} ${innerWidth}x${innerHeight}${fps ? ' ' + fps + 'fps' : ''} v${APP_V}`); const now = Date.now(); let o = '〔在哪里〕' + L.join(' · '), q = fbL.filter(e => now - e[0] < 240000).slice(-8).reverse().map(e => `${Math.round((now - e[0]) / 1000)}秒前 ${e[1]}`); while (q.length && (o + q.join(' / ')).length > 380) q.pop(); return o.slice(0, 380) + (q.length ? '〔刚才〕' + q.join(' / ') : '');
  }
  const FB_Q = ['卡住了', '看不懂', '太难', '太容易', '不好玩', '很好玩', '没声音', '想加东西'];
  function fbSheet(was) { // 打字的那张：回传写了什么，关掉 = ''
    return new Promise(done => {
      if ($('#fbSh')) return done(''); const b = document.createElement('div'), pick = new Set(); let n = 0, t0 = performance.now(), live = 1; const tick = () => { n++; if (live) requestAnimationFrame(tick); }; requestAnimationFrame(tick); const fps = () => { const s = (performance.now() - t0) / 1000; return s > 0.4 ? Math.round(n / s) : 0; }, end = v => { live = 0; b.remove(); done(v); };
      b.className = 'fb-bg'; b.id = 'fbSh'; b.innerHTML = `<form class="fb-c fb-w" role="dialog" aria-modal="true" aria-labelledby="fwT" novalidate><button type="button" class="fb-x" id="fwX" aria-label="关掉">×</button><h3 id="fwT">讲一句就好</h3><div class="fb-q">${FB_Q.map(q => `<button type="button" data-fq="${q}">${q}</button>`).join('')}</div><textarea id="fwI" maxlength="600" rows="3" aria-label="写 feedback" placeholder="哪里怪、想加什么。可以按键盘的麦克风用讲的"></textarea><p class="fb-h" id="fwH"></p><button class="fb-go" id="fwGo">送出去</button></form>`;
      document.body.appendChild(b); const i = b.querySelector('#fwI'), f = b.firstChild; i.value = was || fbWas; const w = fbWhere(0).split('〔刚才〕')[0].slice(5).split(' · '); b.querySelector('#fwH').textContent = '会一起送：' + w.slice(0, -1).join(' · ') + '，和刚才发生的事';
      for (const k of ['keydown', 'keyup']) b.addEventListener(k, e => { e.stopPropagation(); if (k === 'keydown' && e.key === 'Escape') { fbWas = i.value; end(''); } });
      b.querySelectorAll('[data-fq]').forEach(q => (q.onclick = () => { const v = q.dataset.fq; pick.has(v) ? pick.delete(v) : pick.add(v); q.classList.toggle('on', pick.has(v)); })); b.querySelector('#fwX').onclick = () => { fbWas = i.value; end(''); };
      f.onsubmit = e => { e.preventDefault(); const t = i.value.trim(), m = [[...pick].join('、'), t].filter(Boolean).join('：'); if (!m) { f.classList.remove('no'); void f.offsetWidth; f.classList.add('no'); i.focus(); return; } fbWas = ''; end([m, fbWhere(fps())]); }; if (!('ontouchstart' in window) || was) setTimeout(() => i.isConnected && i.focus(), 60);
    });
  }
