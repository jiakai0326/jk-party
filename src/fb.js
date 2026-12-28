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
  function fbOdd(s) { // 全形转半形、看不见的字拿掉；中文中间塞空格或符号也认得
    const t = String(s || '').normalize('NFKC').toLowerCase().replace(/\p{Cf}/gu, ''), c = t.replace(/(\p{sc=Han})([\s\p{P}\p{S}]+)(?=\p{sc=Han})/gu, (_, h, m) => h + (/[。！？!?\n]/.test(m) ? '。' : ''));
    const pw = /忘记(?:了|自己的|我的)?密码|密码(?:不对|错|锁)|重设|\breset\b|\bforgot\b/.test(c); // 登入密码真的出问题的人，不要逗他
    for (const [k, r] of FB_ODD) if ((r.test(t) || r.test(c)) && !(k === '秘密' && pw)) return k; return '';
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
