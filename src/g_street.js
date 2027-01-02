  // ═════════ 🥋 街头格斗（1 对 1，2026-12-29 重做）═════════
  // 玩法：没有走路、没有出拳按钮，只有滑动。↑ 跳（空中再滑一次 = 二段跳）；空中 ↓ 或往前 = 斜斜踩下去；地上往前 = 冲撞；往后 = 弹开；地上 ↓ = 蹲；
  // 大招格满了连点两下 = 大招；头上转星星时狂点快点醒。先赢 3 回合。其他人在旁边看，赢的人留下打下一个。
  //
  // 【网络：两边怎样永远看到一样的结果】
  // 1. 打架的规则（sfStep）是一条「一格一格走」的公式：一秒 60 格，只用加减乘除，不用 sin / random，所以同样的按键在每台手机算出来一定一样。
  // 2. 手机之间不送位置、不送血，只送按键：「第几格、按了什么」（sfi）。每一包都带最近的 14 个按键，掉了一包也补得回来；中间真的少了就讨整份（sfq → sfs）。
  // 3. 自己的按键马上动。对方的按键晚到（80–250ms）时，倒回那一格重新算到现在（一次最多几十格，不到 1ms）。
  //    所以没有「谁说了算」：打中、扣血、K.O. 都是两边各自算、答案一样。出招前都有 3–4 格预备动作 + 打中停顿，倒回去的那几格刚好被盖住，看不太出来。
  // 4. 公平：两边的格数用来回时间对齐（快的那边走慢 3%，不会有人永远早看到）；网络越慢，自己的按键晚 1–5 格才算（画面和声音还是马上有反应），两边一样多。
  // 5. 对方超过 1 秒没消息：两边一起停住等他，不会一个人继续打站着不动的人。真的走了（15 秒）房主写 g.auto = 电脑接手，回来的下一回合还给他。
  // 6. K.O. 要等「两边的按键都到齐」才算数，才由房主写进房间（sfRoundEnd 带回合号码，迟到的上一回合不算）。换房主：新房主手上本来就有同一份，接着写。
  // 7. 旁边看的人：收同样的按键，慢几格看，不会倒带。中途进来、重开网页：讨整份按键，几毫秒算到现在。房主每一秒送一次对答案（血 + 位置），不一样就跟房主拿整份。
  /* SF-SIM 开始：这一段不可以用浏览器的东西，test/t_street_sim.js 会直接拿去跑 */
  const SF = { HP: 100, WINS: 3, TIME: 45, X: 4.3, INTRO: 100, H: 1.9, DMG: 12, GAIN: 12, SUP: 42 }; // X = 场地一半（米），INTRO = 开打前几格，SUP = 大招演出停几格
  // 六种打法（跟人物无关）：jv 跳的力气、j2 二段跳、g 重力、dx dy 俯冲方向（长度 1）、ds 俯冲速度、ps 冲撞速度、bk 后闪速度、pow 力气
  const SF_CH = [
    { k: 'fist', n: '重拳派', c: '#ff8a5c', jv: 14.6, j2: 12.4, g: 40, dx: 0.6428, dy: 0.766, ds: 15.5, ps: 11.5, bk: 8.6, pow: 1.14, sup: 'slam', sn: '蹦天锤', st: '跳上去砸下来，地上两边都有震波', tip: '力气最大' },
    { k: 'kick', n: '快脚派', c: '#ffc93c', jv: 14.2, j2: 12.2, g: 42, dx: 0.7547, dy: 0.6561, ds: 20, ps: 14.5, bk: 10.4, pow: 1.02, sup: 'rush', sn: '穿堂脚', st: '一脚从这头飞到那头', tip: '最快' },
    { k: 'kid', n: '街头派', c: '#6fd67f', jv: 14.8, j2: 12.8, g: 39, dx: 0.7071, dy: 0.7071, ds: 17, ps: 12.6, bk: 9.6, pow: 0.97, sup: 'twist', sn: '龙卷风', st: '放一条很高的龙卷风过去', tip: '什么都会' },
    { k: 'slip', n: '拖鞋派', c: '#b69cff', jv: 14.4, j2: 13.4, g: 38, dx: 0.7431, dy: 0.6691, ds: 16.4, ps: 12.2, bk: 11.2, pow: 0.98, sup: 'rain', sn: '拖鞋雨', st: '拖鞋一只一只追着他掉下来', tip: '后闪最远' },
    { k: 'kite', n: '风筝派', c: '#62d2ff', jv: 13.8, j2: 12.6, g: 31, dx: 0.5, dy: 0.866, ds: 18.4, ps: 11.8, bk: 9.2, pow: 1.02, sup: 'drop', sn: '天上来', st: '飞到天上，照影子直直掉下来', tip: '跳最高、飘最久' },
    { k: 'cake', n: '年糕派', c: '#ff9fcf', jv: 14, j2: 12.2, g: 38, dx: 0.6691, dy: 0.7431, ds: 16, ps: 13, bk: 9, pow: 1, sup: 'big', sn: '变大个', st: '五秒变很大，踩人更痛、推不动', tip: '黏着人打' },
  ];
  // 怪规则：一场抽一条
  const SF_MOD = {
    none: ['普通', '没有怪规则'], half: ['半条命', '血只有一半'], one: ['碰一下就倒', '谁先打中谁赢'], sup: ['大招决定', '大招格涨很快，中大招直接倒'],
    toll: ['跳要付血', '跳一下扣一点血'], moon: ['月球老街', '跳很高、掉很慢'], boun: ['弹弹墙', '飞更远，撞墙很痛'],
  };
  const sfMan = (i, C) => ({ x: i ? 2.3 : -2.3, y: 0, vx: 0, vy: 0, f: i ? -1 : 1, st: 'idle', t: 0, hp: C.mod === 'half' ? 50 : C.mod === 'one' ? 1 : SF.HP, mt: 0, j: 0, bd: 0, hc: 0, ht: 0, sf: 0, sl: 0, iv: 0, hk: 0, y0: 0, tx: 0, big: 0, wl: 0, q: '', qt: 0, n: 0 });
  const sfNew = C => ({ k: 0, fz: 0, fw: -1, fk: 0, ov: -1, ok: 0, sd: 0, pr: [], p: [sfMan(0, C), sfMan(1, C)] });
  const sfCopy = s => ({ ...s, pr: s.pr.map(a => ({ ...a })), p: [{ ...s.p[0] }, { ...s.p[1] }] });
  const sfMax = C => (C.mod === 'half' ? 50 : C.mod === 'one' ? 1 : SF.HP);
  const sfBig = p => (p.big > 0 ? 1.55 : 1);
  const sfTall = p => (p.st === 'dash' || p.st === 'dash0' ? 1.02 : p.st === 'duck' ? 0.78 : p.st === 'dive' || p.st === 'land' ? 1.25 : 1.62) * sfBig(p); // 会被打到的高度
  const sfOpen = p => p.iv <= 0 && p.st !== 'hurt' && p.st !== 'ko' && !(p.st === 'sup' && p.sf === 9); // 打得到他吗（飞在空中被打的那一下、刚爬起来打不到）
  const sfAtk = p => (p.hk ? 0 : p.st === 'dive' ? 2 : p.st === 'dash' ? 1 : 0);
  function sfTouch(p, o) { // 我的脚 / 肩膀碰到他吗
    const b = sfBig(p), dv = p.st === 'dive', cx = p.x + p.f * (dv ? 0.36 : 0.46) * b, cy = p.y + (dv ? 0.34 : 0.62) * b, r = (dv ? 0.5 : 0.46) * b, hw = 0.36 * sfBig(o), dx = Math.max(0, Math.abs(cx - o.x) - hw), dy = cy < o.y ? o.y - cy : cy > o.y + sfTall(o) ? cy - o.y - sfTall(o) : 0;
    return dx * dx + dy * dy < r * r;
  }
  function sfDo(s, i, a, C, ev) { // 一个按键。做得到就做，回 1；现在不能做回 0（先记着，等一下马上做）
    const p = s.p[i], o = s.p[1 - i], c = SF_CH[C.ch[i]], g = p.y <= 0, m = C.mod, to = o.x > p.x ? 1 : o.x < p.x ? -1 : p.f;
    if (p.st === 'stun') { p.sl -= 9; ev('mash', i); return 1; } if (a === 'm') return 1;
    if (a === 'h0') { if (s.ov < 0) sfHurt(s, i, 999, -p.f, 4, 6, C, ev, 'dive'); return 1; } if (a[0] === 'h') { p.hp = Math.max(1, Math.min(p.hp, +a.slice(1) || 1)); return 1; } // 测试用：只能扣自己的血
    const free = p.st === 'idle' || p.st === 'jump' || p.st === 'duck' || (p.st === 'back' && p.t > 5);
    if (!free) return 0;
    if (a === 'p') { if (p.mt < 100) return 1; p.mt = 0; p.st = 'sup'; p.t = 0; p.sf = 0; p.hk = 0; p.f = to; p.vx = p.vy = 0; s.fz = SF.SUP; s.fw = i; s.fk = SF.SUP; ev('super', i, o.x); return 1; }
    const J = m === 'moon' ? 0.8 : 1;
    if (a === 'u') {
      if (!g && p.j > 0) return 1; if (m === 'toll') { const d = Math.min(1.6, p.hp - 1); if (d > 0) { p.hp -= d; ev('toll', i); } }
      if (g) { p.vy = c.jv * J; p.vx *= 0.45; p.j = 0; p.bd = 0; } else { p.vy = c.j2 * J; p.vx *= 0.5; p.j = 1; }
      p.y = Math.max(p.y, 0.001); p.st = 'jump'; p.t = 0; ev(g ? 'jump' : 'jump2', i); return 1;
    }
    const d = a === 'l' ? -1 : a === 'r' ? 1 : to, fwd = d === to;
    if (!g && (a === 'd' || fwd)) { if (p.y < 0.3 && p.vy > 0) return 0; p.st = 'dive0'; p.t = 0; p.f = to; p.vx = p.f * 1.2; p.vy = 1.4; p.hk = 0; ev('dive', i); return 1; }
    if (a === 'd') { p.st = 'duck'; p.t = 0; p.vx = 0; return 1; }
    if (fwd) { p.st = 'dash0'; p.t = 0; p.f = to; p.vx = 0; p.hk = 0; ev('dash', i); return 1; }
    if (!g) { if (p.bd) return 1; p.bd = 1; p.vx = d * c.bk * 0.78; p.vy = Math.max(p.vy * 0.4, 3.4); p.st = 'back'; p.t = 0; p.f = to; ev('back', i); return 1; }
    p.st = 'back'; p.t = 0; p.vx = d * c.bk; p.vy = 5.4; p.y = 0.001; p.j = 0; p.bd = 0; p.f = to; ev('back', i); return 1;
  }
  function sfHurt(s, i, dm, dir, kx, ky, C, ev, kind) { // i 被打：扣血、飞出去
    const p = s.p[i], o = s.p[1 - i], big = p.big > 0; dm = Math.round(dm * (big ? 0.8 : 1) * 10) / 10; if (p.st === 'stun') dm = Math.round(dm * 1.2 * 10) / 10;
    if (C.mod === 'one' || (C.mod === 'sup' && kind === 'sup') || s.sd) dm = 999; const K = C.mod === 'sup' ? 2.4 : 1;
    p.hp = Math.max(0, Math.round((p.hp - dm) * 10) / 10); p.mt = Math.min(100, p.mt + 5 * K); if (kind !== 'sup') o.mt = Math.min(100, o.mt + SF.GAIN * K); o.hc = 0; p.hc++; p.ht = 150; p.n++;
    ev('hit', i, kind, Math.min(dm, 99), dir);
    if (p.hp <= 0) { p.st = 'ko'; p.t = 0; p.vx = dir * 7.5; p.vy = 7.5; p.y = Math.max(p.y, 0.001); p.big = 0; p.wl = 0; s.fz = 16; s.fw = -1; if (s.ov < 0) { s.ov = 1 - i; s.ok = s.k; ev('ko', i); } return; }
    if (big && kind !== 'sup') { p.iv = 16; p.vx = dir * 2; return; } // 变大的时候推不动
    const kk = C.mod === 'boun' ? 1.7 : 1; p.sl = 0; p.sf = 0; if (p.hc >= 3 && kind !== 'sup') { p.sl = 1; p.hc = 0; } p.st = 'hurt'; p.t = 0; p.vx = dir * kx * kk; p.vy = ky; p.y = Math.max(p.y, 0.001); p.wl = 0; p.q = '';
  }
  function sfSup(s, i, C, ev) { // 大招：一格一格演。t = 演出结束后第几格
    const p = s.p[i], o = s.p[1 - i], c = SF_CH[C.ch[i]], t = p.t, D = 1 / 60, end = () => { p.st = p.y > 0 ? 'jump' : 'land'; p.t = 0; p.sf = 0; p.j = 1; p.hk = 1; }, dir = () => (o.x >= p.x ? 1 : -1), P = Math.min(1.12, Math.max(0.92, c.pow));
    const body = (w, h, dm, kx, ky) => { if (p.hk || !sfOpen(o)) return; if (Math.abs(o.x - p.x) < w + 0.36 * sfBig(o) && o.y < p.y + h && o.y + sfTall(o) > p.y) { p.hk = 1; s.fz = 13; sfHurt(s, 1 - i, dm, dir(), kx, ky, C, ev, 'sup'); } };
    if (c.sup === 'slam') { if (t === 1) { p.vy = 17; p.y = 0.01; p.tx = o.x; } if (t < 24) p.tx = o.x; p.vx = Math.max(-9, Math.min(9, (p.tx - p.x) * 3)); p.vy -= (t < 26 ? 34 : 64) * D; if (t > 26) body(0.55, 0.9, 28, 8, 8); if (t > 6 && p.y <= 0) { p.y = 0; p.vx = p.vy = 0; ev('slam', i, p.x); s.fz = Math.max(s.fz, 5); for (const d of [-1, 1]) s.pr.push({ k: 'wave', b: i, x: p.x + d * 0.5, y: 0, d, t: 0, h: p.hk }); end(); p.t = -10; } }
    else if (c.sup === 'rush') { if (t < 12) { p.vx = -p.f * 1.5; p.vy = 0; p.y = Math.max(0, p.y - 0.3); } else { if (t === 12) ev('rush', i); p.vx = p.f * 21; p.vy = 0; p.y = Math.max(p.y - 0.1, 0.18); body(0.7, 1.5, 27, 9, 7); if ((p.f > 0 ? p.x >= SF.X - 0.02 : p.x <= -SF.X + 0.02) || t > 44) { p.vx = -p.f * 3; end(); } } }
    else if (c.sup === 'twist') { p.vx = 0; p.vy = p.y > 0 ? p.vy - 30 * D : 0; if (t === 12) { ev('twist', i); s.pr.push({ k: 'twist', b: i, x: p.x + p.f * 0.7, y: 0, d: p.f, t: 0, h: 0 }); } if (t > 26) end(); }
    else if (c.sup === 'rain') { p.vx = 0; p.vy = p.y > 0 ? p.vy - 30 * D : 0; if (t >= 8 && t <= 80 && (t - 8) % 18 === 0) { s.pr.push({ k: 'slip', b: i, x: Math.max(-SF.X, Math.min(SF.X, o.x + o.vx * 0.12)), y: 6.4, d: p.f, t: 0, h: 0 }); ev('throw', i); } if (t > 40) end(); }
    else if (c.sup === 'drop') { if (t < 10) { p.vy = 34; p.vx = 0; } else if (t < 44) { p.sf = 9; p.y = 8; p.vy = 0; p.vx = Math.max(-11, Math.min(11, (o.x - p.x) * 9)); if (t > 34) p.vx = 0; } else { p.sf = 0; p.vx = 0; p.vy = -25; if (t === 44) ev('fall', i); body(0.72, 1.1, 30, 8, 8); if (p.y <= 0.45) { p.y = 0; p.vy = 0; ev('slam', i, p.x); s.fz = Math.max(s.fz, 5); end(); p.t = -8; } } }
    else { p.vx = 0; if (t === 1) { p.big = 330; ev('big', i); } p.vy = p.y > 0 ? p.vy - 30 * D : 0; if (t > 8) end(); }
  }
  function sfStep(s, A, B, C, ev) { // 走一格。A、B = 这一格两个人按了什么（字串的 list，或 null）
    s.k++; const live = s.k > SF.INTRO && s.ov < 0, D = 1 / 60, M = C.mod === 'moon' ? 0.5 : 1;
    for (let i = 0; i < 2; i++) { const p = s.p[i], L = i ? B : A; if (p.qt > 0 && --p.qt <= 0) p.q = ''; if (L && s.k > SF.INTRO - 7 && s.ov < 0) for (const a of L) { if (p.st === 'stun') { sfDo(s, i, a, C, ev); p.q = ''; } else if (a !== 'm') { p.q = a; p.qt = 11; } } }
    if (s.fz > 0) { s.fz--; if (!s.fz) s.fw = -1; for (const p of s.p) if (p.q) p.qt = Math.max(p.qt, 6); return s; }
    if (live) { const w = [0, 0]; for (let i = 0; i < 2; i++) { const p = s.p[i]; if (p.q && !s.fz) { const a = p.q; if (a === 'p' && s.p[1 - i].q === 'p' && i === 0 && p.mt >= 100 && s.p[1].mt >= 100 && s.p[1].mt > p.mt) continue; if (sfDo(s, i, a, C, ev)) { p.q = ''; p.qt = 0; w[i] = 1; } } } if (s.fz) return s; }
    for (let i = 0; i < 2; i++) { // 每个人走一格
      const p = s.p[i], o = s.p[1 - i], c = SF_CH[C.ch[i]]; p.t++; if (p.iv > 0) p.iv--; if (p.big > 0 && p.st !== 'sup') { p.big--; if (!p.big) ev('small', i); } if (p.ht > 0 && --p.ht <= 0) p.hc = 0;
      const G = c.g * M, sp = p.big > 0 ? 0.92 : 1;
      if (p.st === 'idle') { p.vx *= 0.8; p.vy = 0; p.f = o.x > p.x ? 1 : o.x < p.x ? -1 : p.f; }
      else if (p.st === 'duck') { p.vx = 0; if (p.t > 16) { p.st = 'idle'; p.t = 0; } }
      else if (p.st === 'jump') { p.vy -= G * D; p.f = o.x > p.x ? 1 : o.x < p.x ? -1 : p.f; }
      else if (p.st === 'back') { p.vy -= (p.bd ? G : 34) * D; }
      else if (p.st === 'dive0') { p.vy -= 10 * D; if (p.t > 4) { p.st = 'dive'; p.t = 0; p.y0 = p.y; p.vx = p.f * c.dx * c.ds * sp; p.vy = -c.dy * c.ds * sp; } }
      else if (p.st === 'dash0') { if (p.t > 3) { p.st = 'dash'; p.t = 0; p.vx = p.f * c.ps * sp; } }
      else if (p.st === 'dash') { if (p.t > 9) { p.st = 'dashr'; p.t = 0; p.vx *= 0.35; } }
      else if (p.st === 'dashr') { p.vx *= 0.82; if (p.t > 8) { p.st = 'idle'; p.t = 0; } }
      else if (p.st === 'land') { p.vx *= 0.8; if (p.t > (p.hk ? 5 : 12)) { p.st = 'idle'; p.t = 0; } }
      else if (p.st === 'hurt') p.vy -= 27 * D;
      else if (p.st === 'stun') { p.vx *= 0.8; p.sl--; if (p.sl <= 0) { p.st = 'idle'; p.t = 0; p.iv = 12; p.hc = 0; ev('wake', i); } }
      else if (p.st === 'ko') { p.vy -= 24 * D; if (p.y <= 0) p.vx *= 0.9; }
      else if (p.st === 'sup') sfSup(s, i, C, ev);
      p.x += p.vx * D; p.y += p.vy * D;
      if (p.x > SF.X || p.x < -SF.X) { const d = p.x > 0 ? 1 : -1; p.x = d * SF.X; if (p.st === 'hurt' && !p.wl && p.vx * d > 3) { p.wl = 1; ev('wall', i, d); p.vx *= -0.45; p.vy = Math.max(p.vy, 4.5); const w = C.mod === 'boun' ? 6 : 2; if (p.hp > w) p.hp = Math.round((p.hp - w) * 10) / 10; else if (p.hp > 1) p.hp = 1; } else if (p.st === 'ko') p.vx *= -0.4; else p.vx = 0; }
      if (p.y <= 0 && p.vy <= 0 && p.st !== 'sup') {
        const v = p.vy; p.y = 0; p.vy = 0;
        if (p.st === 'dive') { p.st = 'land'; p.t = 0; p.vx *= 0.32; p.mt = Math.min(100, p.mt + 3 * (C.mod === 'sup' ? 2.4 : 1)); ev('miss', i); }
        else if (p.st === 'jump' || p.st === 'back' || p.st === 'dive0') { p.st = 'idle'; p.t = 0; p.j = 0; p.bd = 0; if (v < -1) ev('land', i); p.vx *= 0.4; }
        else if (p.st === 'hurt') { p.j = 0; p.bd = 0; if (p.sl) { p.st = 'stun'; p.t = 0; p.sl = 135; ev('stun', i); } else { p.st = 'idle'; p.t = 0; p.iv = 13; ev('land', i); } }
        else if (p.st === 'ko' && v < -4) { p.vy = -v * 0.35; p.y = 0.001; ev('thud', i); }
      }
    }
    const [a, b] = s.p; if (s.ov >= 0) return s;
    // 站在一起：轻轻推开
    if (a.y < 0.8 && b.y < 0.8 && !sfAtk(a) && !sfAtk(b) && a.st !== 'sup' && b.st !== 'sup' && a.st !== 'hurt' && b.st !== 'hurt') { const d = b.x - a.x, m = 0.72 * Math.max(sfBig(a), sfBig(b)); if (Math.abs(d) < m) { const u = (m - Math.abs(d)) * 0.16 * (d < 0 || (d === 0 && a.f < 0) ? -1 : 1); a.x = Math.max(-SF.X, Math.min(SF.X, a.x - u)); b.x = Math.max(-SF.X, Math.min(SF.X, b.x + u)); } }
    // 打中：先看两个人，再一起算，没有谁先谁后
    const la = sfAtk(a), lb = sfAtk(b); let ha = la && sfOpen(b) && sfTouch(a, b), hb = lb && sfOpen(a) && sfTouch(b, a);
    if ((ha || hb) && la && lb) { // 两个人都在出招：踩的赢撞的；都在踩 = 高的赢；差不多高 = 对撞弹开
      const w = la !== lb ? (la > lb ? 1 : -1) : la === 2 && Math.abs(a.y - b.y) > 0.28 ? (a.y > b.y ? 1 : -1) : 0;
      if (!w) { const d = b.x >= a.x ? 1 : -1; for (const [p, e] of [[a, -d], [b, d]]) { p.st = 'jump'; p.t = 0; p.vx = e * 6.5; p.vy = 7; p.y = Math.max(p.y, 0.001); p.j = 0; p.bd = 0; p.hk = 1; p.mt = Math.min(100, p.mt + 6); } s.fz = 6; ev('clash', 0, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.8); return s; }
      ha = w > 0; hb = w < 0;
    }
    for (const [i, h] of [[0, ha], [1, hb]]) if (h) { const p = s.p[i], o = s.p[1 - i], c = SF_CH[C.ch[i]], dv = p.st === 'dive', dir = o.x === p.x ? p.f : o.x > p.x ? 1 : -1, hi = dv ? Math.min(0.35, Math.max(0, p.y0 - p.y) * 0.11) : 0, pw = c.pow * (p.big > 0 ? 1.45 : 1);
      p.hk = 1; s.fz = dv ? 7 : 5; sfHurt(s, 1 - i, SF.DMG * (dv ? 1 + hi : 0.72) * pw, dir, (dv ? 6.4 : 7) * (0.6 + 0.4 * c.pow), dv ? 6.4 : 5, C, ev, dv ? 'dive' : 'dash');
      if (dv) { p.st = 'jump'; p.t = 0; p.vx = -dir * 3.4; p.vy = 8.4; p.y = Math.max(p.y, 0.001); p.j = 0; p.bd = 0; } else { p.st = 'dashr'; p.t = 2; p.vx = -dir * 2.4; } }
    // 大招丢出来的东西
    for (const q of s.pr) { const o = s.p[1 - q.b]; q.t++; let w = 0.4, h = 0.85, dm = 24;
      if (q.k === 'wave') { q.x += q.d * 10.5 * D; } else if (q.k === 'twist') { q.x += q.d * 6.6 * D; w = 0.5; h = 3; dm = 27; } else { q.y -= 13.5 * D; w = 0.34; h = 0.5; dm = 14; }
      if (!q.h && !s.fz && sfOpen(o) && Math.abs(o.x - q.x) < w + 0.32 * sfBig(o) && o.y < q.y + h && o.y + sfTall(o) > q.y) { q.h = 1; if (q.k === 'wave') s.pr.forEach(z => z.k === 'wave' && z.b === q.b && (z.h = 1)); s.fz = 11; sfHurt(s, 1 - q.b, dm, q.k === 'slip' ? (o.x >= s.p[q.b].x ? 1 : -1) : q.d, q.k === 'slip' ? 3.5 : 7.5, q.k === 'twist' ? 10 : 7, C, ev, 'sup'); if (q.k === 'slip') q.t = 999; }
      if (q.k === 'slip' && q.y <= 0 && q.t < 900) { ev('splat', q.b, q.x); q.t = 999; } }
    if (s.pr.length) s.pr = s.pr.filter(q => q.t < (q.k === 'wave' ? 54 : q.k === 'twist' ? 100 : 200) && Math.abs(q.x) < SF.X + 0.6);
    if (s.ov < 0 && s.k >= SF.INTRO + SF.TIME * 60 && !s.fz) { // 时间到：血多的赢；一样多 = 下一下赢，再打 10 秒
      if (a.hp !== b.hp) { s.ov = a.hp > b.hp ? 0 : 1; s.ok = s.k; ev('time', s.ov); } else if (!s.sd) { s.sd = 1; ev('sudden', 0); } else if (s.k >= SF.INTRO + (SF.TIME + 10) * 60) { s.ov = a.mt !== b.mt ? (a.mt > b.mt ? 0 : 1) : C.sd % 2; s.ok = s.k; ev('time', s.ov); } }
    return s;
  }
  // 🤖 电脑：看的是「几格以前」的画面（反应时间），会先跳高、会后闪骗你踩空、会撞没站稳的人。lv 0 简单 1 普通 2 厉害
  const SF_LV = [{ rt: 24, th: 16, hit: 0.5, dodge: 0.2, bait: 0.1, sup: 0.3 }, { rt: 17, th: 9, hit: 0.72, dodge: 0.42, bait: 0.24, sup: 0.55 }, { rt: 11, th: 5, hit: 0.92, dodge: 0.68, bait: 0.34, sup: 0.85 }];
  function sfDiveHit(p, o, c, w) { // 现在踩下去会不会碰到：两个人都照现在的速度往前算
    let x = p.x, y = p.y, ox = o.x, oy = o.y, vy = o.vy; const f = o.x >= p.x ? 1 : -1, air = o.y > 0; for (let t = 0; t < 40; t++) { if (t > 4) { x += f * c.dx * c.ds / 60; y -= c.dy * c.ds / 60; } ox += o.vx / 60 * (air ? 1 : 0.4); if (air) { vy -= 38 / 60; oy = Math.max(0, oy + vy / 60); } if (y <= 0) return 0; const dx = Math.abs(x + f * 0.36 - ox), cy = y + 0.34; if (dx < 0.76 * w && cy > oy - 0.4 * w && cy < oy + 1.6) return 1; } return 0;
  }
  function sfBrain(o0, p, m, C, i, R, s) { // o0 = 几格以前看到的对方，p = 我现在，m = 这个电脑记着的东西，R = 0–1 随机
    const L = SF_LV[C.lv == null ? 1 : C.lv], c = SF_CH[C.ch[i]], oc = SF_CH[C.ch[1 - i]]; if (s.ov >= 0 || s.k <= SF.INTRO) return ''; if (p.st === 'stun') return s.k % (9 - (C.lv || 0) * 2) === 0 ? 'm' : '';
    if (p.st !== 'idle' && p.st !== 'jump' && !(p.st === 'back' && p.t > 6)) return ''; if (s.k < (m.w || 0)) return ''; const say = (a, w) => { m.w = s.k + (w == null ? L.th * (0.5 + R()) : w); return a; };
    const d = o0.x - p.x, ad = Math.abs(d), to = d >= 0 ? 'r' : 'l', bk = d >= 0 ? 'l' : 'r', air = p.y > 0, wall = SF.X - Math.abs(p.x) < 0.9 && p.x * d < 0;
    const sp = s.pr.find(q => q.b !== i && !q.h && Math.abs(q.x - p.x) < 2.6); if (sp || o0.st === 'sup') { if (m.dg !== s.k - (s.k % 30)) { m.dg = s.k - (s.k % 30); m.ok = R() < L.dodge + 0.12; } const k = oc.sup; if (m.ok) { if (k === 'rain' || k === 'drop') { if (!air && R() < 0.2) return say(wall || R() < 0.4 ? to : bk, 10); } else if (k === 'twist' || k === 'rush' || k === 'slam') { if (!air) return say('u', 9); if (p.vy < 3 && !p.j) return say('u', 14); if (air) return ''; } } }
    const dang = o0.st === 'dive' || o0.st === 'dive0' ? sfDiveHit(o0, { ...p, vx: p.vx, vy: p.vy }, oc, 1.25) : o0.st === 'dash' || o0.st === 'dash0' ? !air && ad < 2.8 : 0;
    if (dang) { const t = o0.n * 7 + (o0.st[1] === 'i' ? 1 : 2); if (m.see !== t || s.k - m.sk > 30) { m.see = t; m.sk = s.k; m.av = R() < L.dodge; } if (m.av) { m.av = 0; if (o0.st[1] === 'a') return say('u', 6); if (!air) return say(R() < 0.72 && !wall ? bk : R() < 0.5 ? to : 'u', 7); return say(p.bd || R() < 0.4 ? (p.j ? 'd' : 'u') : bk, 7); } }
    if (p.mt >= 100 && (o0.st === 'stun' || o0.st === 'land' || o0.st === 'jump' || R() < 0.06) && R() < L.sup * 0.35) return say('p', 20);
    if (o0.st === 'stun') { if (!air) return say(ad < 2 ? to : 'u', 9); if (sfDiveHit(p, o0, c, 0.9)) return say('d', 10); return ''; }
    if (air) { if (o0.st !== 'hurt' && s.k % 3 === 0 && sfDiveHit(p, o0, c, 1.15 - L.hit * 0.35) && p.y > 0.7) return R() < L.hit ? say('d') : say('', 4); if (p.vy < 2 && !p.j && ad < 4 && R() < 0.05 + (o0.y > p.y ? 0.12 : 0)) return say('u', 6); if (!p.bd && ad < 1.8 && p.vy < 4 && R() < L.bait * 0.12) return say(bk, 8); if (p.vy < -7 && ad > 2 && p.y > 1 && R() < 0.06) return say('d'); return ''; }
    if ((o0.st === 'land' || o0.st === 'dashr') && ad < 2.9 && R() < L.hit * 0.5) return say(to);
    if (m.w && R() > 0.6) return ''; const r = R(); if (ad < 1.5 && r < L.bait && !wall) return say(bk); if (ad < 2.6 && o0.y < 0.3 && r < 0.2) return say(to); if (r < 0.9) return say('u', 8); return say(ad > 2.6 ? to : wall ? 'u' : bk);
  }
  // ── 时间线：两个人的按键 + 可以倒回去重算 ──
  function sfNet(C) {
    const N = { C, s: sfNew(C), in: [[], []], at: [{}, {}], hz: [0, 0], ring: [], ev: [], rb: 0, re: 0 }; // hz = 这个人的按键到第几格为止都到齐了
    let cur = 0; const ev = (t, i, a, b, c) => N.ev.push({ k: cur, t, i, a, b, c });
    N.step = () => { N.ring[N.s.k % 160] = sfCopy(N.s); cur = N.s.k + 1; sfStep(N.s, N.at[0][cur] || null, N.at[1][cur] || null, C, ev); if (N.ev.length > 700) N.ev.splice(0, 300); };
    N.back = (k, to) => { // 倒回去：第 k 格重新算，算到第 to 格
      const r = N.ring[(k - 1) % 160]; N.s = r && r.k === k - 1 ? sfCopy(r) : sfNew(C); if (!(r && r.k === k - 1)) N.re++; N.rb++; let n = N.ev.length; while (n > 0 && N.ev[n - 1].k > N.s.k) n--; N.ev.length = n; while (N.s.k < to) N.step();
    };
    N.put = (i, k, a) => { N.in[i].push([k, a]); (N.at[i][k] || (N.at[i][k] = [])).push(a); };
    N.add = (i, from, L, hz) => { // 对方送来的：从第 from 个按键开始。中间少了回 false
      const I = N.in[i], have = I.length; if (from > have) return false; let lo = 1e9; for (let j = have - from; j < L.length; j++) { const [k, a] = L[j]; N.put(i, k, a); if (k < lo) lo = k; } if (hz > N.hz[i]) N.hz[i] = hz; if (lo <= N.s.k) N.back(lo, N.s.k); return true;
    };
    N.cut = (i, n) => { if (N.in[i].length <= n) return; const lo = N.in[i][n][0]; N.in[i].length = n; N.at[i] = {}; for (const [k, a] of N.in[i]) (N.at[i][k] || (N.at[i][k] = [])).push(a); if (lo <= N.s.k) N.back(lo, N.s.k); }; // 换人控制：第 n 个以后的不算
    N.full = (I, hz, to) => { N.in = [[], []]; N.at = [{}, {}]; for (const i of [0, 1]) for (const [k, a] of I[i]) N.put(i, k, a); N.hz = hz.slice(); N.ring = []; N.s = sfNew(C); N.ev = []; const z = to == null ? Math.min(hz[0], hz[1]) : to; while (N.s.k < z) N.step(); };
    N.conf = () => Math.min(N.hz[0], N.hz[1]);
    N.sum = k => { const r = k === N.s.k ? N.s : N.ring[k % 160]; if (!r || r.k !== k) return null; const [a, b] = r.p; return Math.round(a.hp * 10) * 7 + Math.round(b.hp * 10) * 1013 + Math.round(a.x * 100) * 31 + Math.round(b.x * 100) * 97 + r.ov; };
    return N;
  }
  // 一台手机：own = 我这台控制的（自己 / 房主帮电脑）。两边都没有 = 在旁边看
  function sfLink(C, own) {
    const N = sfNet(C), L = { N, own: own.slice(), lag: 0, rtt: 0, rs: [], off: [null, null], at: [-1e9, -1e9], pz: [0, 0], pr: [0, 0], acc: 0, ask: 0, wait: 0, bad: 0, sp: 1, df: 0 }, T = 60 / 1000;
    L.press = (i, a) => { const k = Math.max(N.s.k + 1 + L.lag, N.hz[i] + 1); N.put(i, k, a); return k; };
    L.far = () => !(own[0] && own[1]) && (L.own[0] ? !L.own[1] : L.own[1]);
    L.tick = (now, dt) => { // 该走几格就走几格
      const o = L.own, k0 = N.s.k; let sp = 1, max = 1e9, n = 0;
      if (!o[0] && !o[1]) { const c = N.conf(), g = c - N.s.k; max = c; sp = 1 + Math.max(-0.6, Math.min(1.5, (g - 7) * 0.05)); if (g > 120) sp = 0, n = g - 8; }
      else if (o[0] !== o[1]) { const j = o[0] ? 1 : 0; max = N.hz[j] + 60; if (L.off[j] != null) { const d = N.s.k - (L.off[j] + now * T); L.df = d; sp = 1 - Math.max(-0.08, Math.min(0.08, d * 0.012)); if (N.s.k < SF.INTRO - 10 ? Math.abs(d) > 5 : Math.abs(d) > 24) sp = d > 0 ? 0.35 : 2.2; } }
      L.acc += Math.min(dt, 100) * T * sp; n += Math.floor(L.acc); L.acc -= Math.floor(L.acc); let m = 0; while (m < n && N.s.k < max) { N.step(); m++; for (const i of [0, 1]) if (L.own[i]) N.hz[i] = Math.max(N.hz[i], N.s.k + L.lag); }
      L.wait = n && !m && (o[0] || o[1]) ? L.wait + dt : m ? 0 : L.wait; return N.s.k - k0;
    };
    L.pack = (i, now) => { const I = N.in[i], s = Math.max(0, I.length - 14), j = 1 - i; return { n: N.s.k, k: N.hz[i], s, a: I.slice(s), z: Math.round(now), y: L.pz[j] ? [L.pz[j], Math.round(now - L.pr[j])] : 0 }; };
    L.got = (i, m, now) => { // 收到第 i 个人的一包
      if (L.own[i]) return true; if (m.y && L.own[1 - i]) { const r = now - m.y[0] - m.y[1]; if (r >= 0 && r < 4000) { L.rs.push(r); if (L.rs.length > 12) L.rs.shift(); const q = L.rs.slice().sort((a, b) => a - b); L.rtt = q[Math.floor(q.length * 0.4)]; const w = L.rtt * 0.5 * T; L.lag = Math.max(0, Math.min(5, Math.ceil((w - 4) * 0.5))); } }
      if (m.z) { L.pz[i] = m.z; L.pr[i] = now; } const e = m.n + L.rtt * 0.5 * T - now * T; L.off[i] = L.off[i] == null || Math.abs(e - L.off[i]) > 30 ? e : L.off[i] + (e - L.off[i]) * 0.12; L.at[i] = now; return N.add(i, m.s, m.a, m.k);
    };
    return L;
  }
  /* SF-SIM 结束 */

  // ── 这台手机：连线、按键、回合 ──
  let sf = null; POS_T.add('sfi'); // sfi 每包带最近 14 个按键：排队只留最新那包就够
  const sfGet = () => S && S.phase === 'play' && S.game === 'street' && S.g, sfOpp = (G, id) => G.pair.find(x => x !== id), sfHash = (a, b) => ((a + b * 7919) % 2147483647) | 0;
  const sfAi = (G, id) => isBot(id) || !!(G.auto && G.auto[id]), sfCtl = (G, id) => (sfAi(G, id) ? S.hostId : id); // 这个人现在由谁的手机控制
  function sfStop() { if (!sf) return; gfxMkOff(sf); cancelAnimationFrame(sf.raf); removeEventListener('keydown', sf.kd); removeEventListener('pointermove', sfMove); removeEventListener('pointerup', sfUp); removeEventListener('pointercancel', sfUp); sfOff3(); sf = null; }
  function sfSetup(V) {
    const g = V.g, key = code + ':' + V.gid + ':' + g.seed; if (sf && sf.key === key) return sf; sfStop(); sfAnims();
    const w = (sf = { key, round: 0, canvas: document.createElement('canvas'), L: null, C: null, body: {}, last: performance.now(), sent: 0, v: [sfV(0), sfV(1)], fx: [], cam: null, bots: [{}, {}], mis: 0, hint: store.get('pg.sfHint', {}) || {}, raf: 0, zm: 1, shake: 0, hot: 0, played: {}, cb: [0, 0], cbT: [0, 0] }); w.canvas.className = 'sf2d';
    const km = { a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r', w: 'u', arrowup: 'u', s: 'd', arrowdown: 'd', ' ': 'p', e: 'p', enter: 'p' };
    w.kd = e => { const k = km[(e.key || '').toLowerCase()]; if (!k || e.repeat || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; const G = sfGet(); if (!G || G.ph !== 'fight' || !G.pair.includes(me.id)) return; e.preventDefault(); sfIn(k); }; addEventListener('keydown', w.kd); addEventListener('pointermove', sfMove); addEventListener('pointerup', sfUp); addEventListener('pointercancel', sfUp);
    const loop = () => { if (!sf || sf.key !== key) return; try { sfFrame(); } catch (e) { console.error(e); } if (sf && sf.key === key) sf.raf = requestAnimationFrame(loop); }; w.raf = requestAnimationFrame(loop);
    if (!window.__xxNo3d) cmLoad3().then(ok => { if (!sf || sf.key !== key) return; if (ok && window.THREE) sf.mk3 = sf3InitG(); else sf.no3d = 1; }); else w.no3d = 1;
    return w;
  }
  function sfRound(G) { // 新的一回合（或重开网页回来）
    const w = sf, now = performance.now(); w.round = G.round; w.sd = sfHash(G.seed, G.round); w.C = { ch: G.pair.map(id => G.ch[id] || 0), mod: SF_MOD[G.mod] ? G.mod : 'none', sd: w.sd, lv: G.lv == null ? 1 : G.lv };
    const own = G.pair.map(id => sfCtl(G, id) === me.id); w.L = sfLink(w.C, own); w.ctl = G.pair.map(id => sfCtl(G, id)); w.base = [0, 0]; w.bots = [{}, {}]; w.v = [sfV(0), sfV(1)]; w.played = {}; w.fx = []; w.ko = 0; w.koT = 0; w.end = 0; w.skip = -1; w.rs = now; w.askT = 0; w.ckT = now; w.frz = 0; w.cb = [0, 0]; w.zm = 1; w.hudK = {}; w.said = ''; w.hold = 0; w.rb = 0;
    const o = rel.get('street:' + w.key + ':' + G.round), late = fx.tk('sf:' + w.key + ':' + G.round) > 1500; if (o && o.in) { w.old = o; sfFull(o.in, o.hz, o.k); } else w.old = null;
    if ((o || late) && G.ph === 'fight' && online.size > 1) w.hold = now + 2500; // 别人手上有最新的：先问，问到才接着打
  }
  function sfFull(I, hz, to) { const w = sf, N = w.L.N; N.full(I, hz, to); w.L.acc = 0; w.skip = N.s.k; w.v = [sfV(0), sfV(1)]; w.ko = w.koT = 0; }
  function sfIn(a) { // 我的一个按键（u d l r p m）
    const w = sf, G = sfGet(); if (!w || !w.L || !G || G.ph !== 'fight' || w.hold) return; const i = G.pair.indexOf(me.id); if (i < 0 || !w.L.own[i] || sfAi(G, me.id)) return; const s = w.L.N.s, p = s.p[i]; if (s.k < SF.INTRO - 8 || s.ov >= 0) return;
    if (p.st === 'stun') a = 'm'; if (a === 'p' && p.mt < 100) { const t = performance.now(); if (t - (w.noT || 0) > 900) { w.noT = t; sfSay('大招还没满', 'sm', 700); } return; }
    w.L.press(i, a); w.v[i].pq = 1; w.sent = 0; if (a !== 'm') sfHintDone(a, i, p, s); fx.vib && fx.vib(a === 'm' ? 6 : 8);
  }
  function sfMsg(m) {
    const w = sf, G = sfGet(); if (!w || !w.L || !G) return; const N = w.L.N, now = performance.now();
    if (m.t === 'sft') { if (m.id !== me.id) sfThrow(m.id, m.e); return; } if (m.r !== G.round || m.r !== w.round || m.sd !== w.sd) return;
    if (m.t === 'sfi') { const i = G.pair.indexOf(m.id); if (i < 0 || w.L.own[i] || !Array.isArray(m.a) || m.c !== sfCtl(G, m.id)) return; if (w.ctl[i] !== m.c) { w.ctl[i] = m.c; N.cut(i, m.b || 0); } if (!w.hold && !w.L.got(i, m, now)) sfAsk(); else if (w.hold && m.n - N.s.k < 90 && m.s <= N.in[i].length && !w.old) { w.hold = 0; w.L.got(i, m, now); } }
    else if (m.t === 'sfq') { if (m.id === me.id || w.hold) return; const own = w.L.own[0] || w.L.own[1]; if (!(own || role === 'host') || now - (w.repT || 0) < 250) return; w.repT = now; bcast({ t: 'sfs', to: m.id, r: w.round, sd: w.sd, in: N.in, hz: N.hz, k: N.s.k, h: role === 'host' ? 1 : 0, f: m.f ? 1 : 0, by: me.id }); }
    else if (m.t === 'sfs' && m.to === me.id && Array.isArray(m.in)) sfRep(G, m);
    else if (m.t === 'sfc' && role !== 'host') { if (N.conf() < m.k || w.hold) return; const h = N.sum(m.k); if (h == null || h === m.h) { if (h != null) w.ck = (w.ck || 0) + 1; return; } if (++w.mis >= 2) { w.mis = 0; w.fixed = (w.fixed || 0) + 1; sfAsk(1); } }
  }
  function sfAsk(f) { const w = sf, now = performance.now(); if (now - w.askT < 400) return; w.askT = now; bcast({ t: 'sfq', id: me.id, r: w.round, sd: w.sd, f: f ? 1 : 0 }); }
  function sfRep(G, m) { // 拿到整份按键
    const w = sf, N = w.L.N, now = performance.now(), okL = L => Array.isArray(L) && L.every(x => Array.isArray(x) && typeof x[0] === 'number' && typeof x[1] === 'string'); if (!okL(m.in[0]) || !okL(m.in[1])) return;
    if (m.f && m.h) { const I = m.in.map((L, i) => (w.L.own[i] ? L.concat(N.in[i].filter(x => x[0] > m.hz[i])) : L)), hz = m.hz.map((h, i) => (w.L.own[i] ? Math.max(h, N.hz[i]) : h)), k = N.s.k; sfFull(I, hz, k); return; } // 跟房主不一样：照房主的
    if (w.hold) { const I = m.in.map((L, i) => (w.old && w.old.in[i].length > L.length ? w.old.in[i] : L)), hz = m.hz.map((h, i) => Math.max(h, w.old ? w.old.hz[i] : 0)), sp = !w.L.own[0] && !w.L.own[1]; sfFull(I, hz, sp ? Math.max(0, Math.min(hz[0], hz[1]) - 8) : m.k); w.hold = 0; w.old = null; w.L.off = [null, null]; return; }
    for (const i of [0, 1]) if (!w.L.own[i]) N.add(i, 0, m.in[i], m.hz[i]);
  }
  function sfOwnUp(G) { // 谁控制谁有变（有人断线、换房主）
    const w = sf, L = w.L; G.pair.forEach((id, i) => { const c = sfCtl(G, id), mine = c === me.id; if (mine && !L.own[i]) { L.own[i] = true; w.ctl[i] = c; w.base[i] = L.N.in[i].length; L.N.hz[i] = Math.max(L.N.hz[i], L.N.s.k + L.lag); } else if (!mine && L.own[i] && !w.end) { L.own[i] = false; L.off[i] = null; } });
  }
  function sfSend(G, now) {
    const w = sf, L = w.L; if (now - w.sent < 33 || G.ph === 'over' && now - w.end > 3000) return; w.sent = now; G.pair.forEach((id, i) => { if (sfCtl(G, id) === me.id && L.own[i]) bcast({ t: 'sfi', id, r: w.round, sd: w.sd, c: me.id, b: w.base[i], ...L.pack(i, now) }); });
    if (role === 'host' && now - w.ckT > 1000) { w.ckT = now; const k = Math.min(L.N.conf(), L.N.s.k) - 2, h = k > 0 ? L.N.sum(k) : null; if (h != null) bcast({ t: 'sfc', r: w.round, sd: w.sd, k, h }); }
  }
  function sfRoundEnd(st, w, rd) { const g = st.g; if (g.ph !== 'fight' || g.round !== rd || g.roundWin[rd]) return false; g.roundWin[rd] = w; g.wins[w] = (g.wins[w] || 0) + 1; g.next = rNow(); if (g.wins[w] >= (g.need || SF.WINS)) { g.ph = 'over'; g.win = w; award(st, [w, sfOpp(g, w)]); st.streetKing = { id: w, n: (st.streetKing && st.streetKing.id === w ? st.streetKing.n : 0) + 1 }; } else g.ph = 'between'; }
  function sfFill(st) { const g = st.g; if (g.ph !== 'pick') return false; for (const id of g.pair) if (!g.picked[id]) g.picked[id] = 1; g.ph = 'fight'; } // 没选的人：用现在圈着的那一派
  function sfHost(g, now) { // 房主的计时器：自动开打、下一回合
    if (g.v !== 2) return; const bots = g.pair.every(isBot); if (g.ph === 'pick') { if (now - g.t0 > (bots ? 2600 : 10400)) ptOnce('sfgo:' + g.seed, () => saveSure(sfFill)); return; }
    if (g.ph === 'between' && now - g.next > 2700) ptOnce('sfnx:' + g.seed + ':' + g.round, () => { const rd = g.round; return saveSure(st => { const q = st.g; if (q.ph !== 'between' || q.round !== rd) return false; q.round++; q.ph = 'fight'; for (const id in q.auto || {}) if (isOn(id) && !(awGone(id) > 3)) delete q.auto[id]; }); });
    const w = sf; if (g.ph !== 'fight' || !w || !w.L || w.round !== g.round) return; const N = w.L.N, rd = g.round, s = N.s;
    if (s.ov >= 0 && s.ok <= N.conf()) { const win = g.pair[s.ov]; ptOnce('sfend:' + g.seed + ':' + rd, () => saveSure(st => sfRoundEnd(st, win, rd))); return; }
    const t = performance.now(), dead = g.pair.find((id, i) => !sfAi(g, id) && !w.L.own[i] && t - Math.max(w.L.at[i], w.rs) > 15000); if (dead) ptOnce('sfau:' + g.seed + ':' + rd + dead, () => saveSure(st => { const q = st.g; if (q.ph !== 'fight' || q.round !== rd) return false; q.auto = { ...(q.auto || {}), [dead]: 1 }; })); // 15 秒没有按键送来：电脑接手
  }
  function sfAway(st, off) { const g = st.g; if (g.v !== 2) return false; if (g.ph === 'pick') { const l = g.pair.filter(id => off(id) && !g.picked[id]); if (!l.length) return false; for (const id of l) g.picked[id] = 1; if (g.pair.every(id => g.picked[id])) g.ph = 'fight'; return; } if (g.ph !== 'fight' && g.ph !== 'between') return false; const l = g.pair.filter(id => !isBot(id) && off(id) && !(g.auto || {})[id]); if (!l.length) return false; g.auto = { ...(g.auto || {}) }; for (const id of l) g.auto[id] = 1; }

  function sfFrame() {
    const G = sfGet(), w = sf; if (!G || !w || G.v !== 2) return; w.fr = (w.fr || 0) + 1; const now = performance.now(), raw = (now - w.last) / 1000, dt = Math.min(0.05, raw); w.last = now; if (!w.canvas.isConnected || G.ph === 'pick') return;
    if (w.round !== G.round || !w.L) sfRound(G); const L = w.L, N = L.N; if (G.ph !== 'fight' && !w.end) { w.end = now; if (N.s.ov >= 0 || w.hold) L.own = [true, true]; w.hold = 0; } sfOwnUp(G);
    let n = 0; if (w.pz) L.acc = 0; /* 测试拍照：停在这一格 */ else if (w.hold) { if (now > w.hold) { w.hold = 0; if (w.old) w.old = null; } else sfAsk(); }
    else if (G.ph === 'fight' || N.s.ov >= 0) { const slow = w.koT && now - w.koT < 850 ? 0.3 : 1; n = L.tick(now, raw * 1000 * slow); if (n > 0 && G.ph === 'fight') sfBots(G); }
    G.pair.forEach((id, i) => (w.body[id] = N.s.p[i])); sfEvents(G, now); sfSend(G, now);
    if (G.ph === 'fight' && !w.hold && (L.own[0] || L.own[1])) rel.put('street:' + w.key + ':' + G.round, () => ({ in: N.in, hz: N.hz, k: N.s.k }));
    const el = w.canvas, W = el.clientWidth, H = el.clientHeight; if (!W || !H) return; gfxMkGo(w); for (const i of [0, 1]) sfLook(G, i, dt, n, now); const q = sfCam(G, W, H, dt, now);
    if (w.r3) sf3Draw(G, q, dt, raw, n, now); if (!w.r3 || gfxWait(w.r3)) sf2Draw(G, q, dt, now); else if (w.c2) { w.c2 = 0; el.getContext('2d').clearRect(0, 0, el.width, el.height); } sfHud(G, q, now, dt);
  }
  function sfBots(G) { const w = sf, N = w.L.N, s = N.s; G.pair.forEach((id, i) => { if (!sfAi(G, id) || !w.L.own[i]) return; const b = s.k - SF_LV[w.C.lv].rt, r = b > 0 && N.ring[b % 160], o = r && r.k === b ? r.p[1 - i] : s.p[1 - i], a = sfBrain(o, s.p[i], w.bots[i], w.C, i, Math.random, s); if (a) w.L.press(i, a); }); }

  // ── 发生了什么 → 声音、震动、特效（倒回重算时同一件事不会放两次）──
  function sfEvents(G, now) {
    const w = sf, N = w.L.N, E = N.ev, s = N.s; let j = E.length; while (j > 0 && E[j - 1].k > s.k - 40) j--; const mine = G.pair.indexOf(me.id);
    for (; j < E.length; j++) { const e = E[j]; if (e.k <= w.skip) continue; const k = e.t + e.i, l = w.played[k]; if (l != null && Math.abs(e.k - l) < (e.t === 'mash' ? 1 : 12)) continue; w.played[k] = e.k; sfEv(G, e, s, mine, now); }
    if (s.ov >= 0 && !w.ko && N.conf() >= s.ok && w.skip < s.ok) { w.ko = 1; w.koT = now; const i = 1 - s.ov, tm = s.p[i].st !== 'ko'; w.hot = now + 3000; if (tm) { sfSay('时间到', 'ko', 1700); sfx.go(); } else { sfSay('K.O.', 'ko', 1700); sfx.boom(); w.shake = 1; w.zm = 1.3; fx.vib && fx.vib(i === mine ? [90, 50, 160] : 60); } }
  }
  function sfEv(G, e, s, mine, now) {
    const w = sf, p = s.p[e.i], v = w.v[e.i], c = SF_CH[w.C.ch[e.i]], t = e.t, my = e.i === mine;
    if (t === 'jump' || t === 'jump2') { sfx.gThrow(t === 'jump' ? 0.4 : 0.6); sfFx(t === 'jump' ? 'dust' : 'ring', p.x, Math.max(0, p.y - 0.1), 5); v.sq = 1; }
    else if (t === 'dive') { sfx.whoosh(); } else if (t === 'dash') { sfx.gThrow(0.9); sfFx('dust', p.x - p.f * 0.4, 0, 6); } else if (t === 'back') { sfx.gThrow(0.5); sfFx('dust', p.x, 0, 4); }
    else if (t === 'land') { sfFx('dust', p.x, 0, 3); v.sq = -0.7; sfx.gLand(0.4); } else if (t === 'miss') { sfFx('dust', p.x + p.f * 0.3, 0, 9); v.sq = -1; sfx.gLand(1); w.shake = Math.max(w.shake, 0.2); }
    else if (t === 'hit') { const sup = e.a === 'sup', big = sup || e.a === 'dive', o = 1 - e.i, y = p.y + (e.a === 'dive' ? 1.05 : 0.8); sfx.gPunch(sup ? 1.5 : 1.2, big ? 1 : 0); if (sup) sfx.boom(); sfFx('hit', p.x - e.c * 0.25, y, sup ? 1.7 : big ? 1.15 : 0.85, c.c); w.shake = Math.max(w.shake, sup ? 1 : big ? 0.62 : 0.4); w.hot = now + 1100; v.fl = 1; if (my) fx.vib && fx.vib(sup ? [50, 30, 90] : 40); else if (o === mine) fx.vib && fx.vib(22);
      w.cb[e.i] = 0; if (now - w.cbT[o] > 2200) w.cb[o] = 0; w.cb[o]++; w.cbT[o] = now; if (w.cb[o] > 1 && p.st !== 'ko') sfCombo(o, w.cb[o]); if (sup) w.zm = 1.18; }
    else if (t === 'wall') { sfx.gPunch(1.2, 1); sfFx('wall', p.x + e.a * 0.3, p.y + 0.8, 1); w.shake = Math.max(w.shake, 0.8); } else if (t === 'clash') { sfx.clack && sfx.clack(); sfx.gPunch(0.8); sfFx('hit', e.a, e.b, 0.9, '#bfe9ff'); w.shake = Math.max(w.shake, 0.4); sfSay('对撞！', 'sm', 600); }
    else if (t === 'stun') { sfx.err(); sfFx('dust', p.x, 0, 8); if (my) sfSay('狂点！快醒！', 'bad', 1500); else sfSay('打晕了！', 'sm', 900); } else if (t === 'wake') { if (my) sfx.ok(); } else if (t === 'mash') { v.pq = 1; if (my) sfx.tap(); }
    else if (t === 'super') { sfx.big(); fx.vib && fx.vib(my ? 60 : 30); sfCine(G, e.i); w.shake = 0; w.hot = now + 1500; } else if (t === 'slam') { sfx.boom(); sfFx('slam', e.a, 0, 1, c.c); w.shake = 1; } else if (t === 'rush') { sfx.whoosh(); w.shake = 0.5; } else if (t === 'twist') { sfx.whoosh(); } else if (t === 'throw') sfx.gThrow(0.8); else if (t === 'fall') sfx.whoosh(); else if (t === 'splat') { sfx.gLand(1); sfFx('dust', e.a, 0, 7); } else if (t === 'big') { sfx.big(); sfFx('ring', p.x, 0.2, 3); w.shake = 0.6; } else if (t === 'small') sfx.pop(); else if (t === 'thud') { sfx.gLand(1.2); sfFx('dust', p.x, 0, 8); w.shake = Math.max(w.shake, 0.35); } else if (t === 'toll') { if (my) v.fl = 0.5; } else if (t === 'sudden') { sfSay('平手！下一下定输赢', 'sm', 1500); sfx.drum(); }
  }
  function sfFx(k, x, y, n, c) { // 特效：3D 用 wkFx，平面用自己的小清单
    const w = sf, r = w.r3 && !gfxWait(w.r3) ? w.r3 : null; if (!r) { w.fx.push({ k, x, y, n, c, t: 0 }); if (w.fx.length > 14) w.fx.shift(); return; } const F = r.fx;
    if (k === 'dust') F.dust(x, y, 0.1, { n }); else if (k === 'ring') F.ring(x, y, 0, { r: 1, t: 0.35 }); else if (k === 'hit') { F.hit(x, y, 0.45, { c: 0xffd84a }); F.spark(x, y, 0.4, { n: Math.round(10 * n), c: 0xffe27a }); sf3Pop(r, x, y, n); } else if (k === 'wall') { F.smoke(x, y, 0, { n: 9, s: 0.7, c: 0xe8cdb8 }); F.hit(x, y, 0.3, { c: 0xffa05a }); sf3Pop(r, x, y, 0.9); } else if (k === 'slam') { F.ring(x, 0, 0, { r: 3.4, t: 0.5 }); F.ring(x, 0, 0, { r: 2, t: 0.4, c: 0xffd98a }); F.smoke(x, 0.1, 0, { n: 16, s: 1.1, c: 0xf0dcc4 }); F.spark(x, 0.3, 0.3, { n: 16, c: 0xffc27a }); }
  }

  // ── 每个人现在长什么样（3D 和平面共用）──
  const sfV = i => ({ x: i ? 2.3 : -2.3, y: 0, ex: 0, ey: 0, sq: 0, pq: 0, fl: 0, an: '', rot: 0, sx: 1, sy: 1, ry: i ? -1.1 : 1.1, b: 1, t: 0, hp: 1, rb: 0, hide: 0, lx: null });
  function sfLook(G, i, dt, n, now) {
    const w = sf, L = w.L, N = L.N, s = N.s, p = s.p[i], v = w.v[i], c = SF_CH[w.C.ch[i]], r0 = s.k > 0 && N.ring[(s.k - 1) % 160], q = r0 && r0.k === s.k - 1 ? r0.p[i] : p, u = s.fz > 0 ? 1 : Math.min(1, L.acc), X = q.x + (p.x - q.x) * u, Y = q.y + (p.y - q.y) * u;
    if (v.rb !== N.rb && v.lx != null) { const d = Math.hypot(v.lx - X, v.ly - Y); if (d > 0.12 && d < 2.6) { v.ex = v.lx - X; v.ey = v.ly - Y; } } v.rb = N.rb; const k = Math.pow(0.002, dt); v.ex *= k; v.ey *= k; if (Math.abs(v.ex) < 0.004) v.ex = 0; if (Math.abs(v.ey) < 0.004) v.ey = 0; // 倒回重算：滑过去，不会跳一下
    v.x = X + v.ex; v.y = Math.max(0, Y + v.ey); v.lx = v.x; v.ly = v.y; const sh = s.fz > 0 && s.fw < 0 && (p.st === 'hurt' || p.st === 'ko') ? Math.sin(now * 0.12) * 0.06 * Math.min(1, s.fz / 5) : 0; v.x += sh;
    let an = 'sfgd', rot = 0, sx = 1, sy = 1, ry = p.f * 1.05, rt = 1.7, sp = 0, hide = 0; const f = p.f, st = p.st, over = G.ph !== 'fight', won = G.roundWin[G.round], lost = over && s.ov < 0 && won && won !== G.pair[i];
    if (lost) { an = 'ko'; rt = 9; } else if (over && s.ov < 0 && won) an = 'cheer';
    else if (s.k < 46 && s.ov < 0) { const a = Math.max(0, 1 - s.k / 40); v.x += -f * a * 2.4; an = a > 0 ? 'run' : 'sfgd'; rt = 1; } else if (s.k < SF.INTRO && s.ov < 0) { an = s.k < 78 && i === (s.k < 62 ? 0 : 1) ? 'sftn' : 'sfgd'; rt = 1; }
    else if (st === 'idle') { an = s.ov === i && s.k - s.ok > 34 ? 'cheer' : p.hp < sfMax(w.C) * 0.25 ? 'sftd' : 'sfgd'; rt = 1; if (an === 'cheer') ry = f * 0.5; }
    else if (st === 'jump') { if (p.hk || p.j) { const z = Math.min(1, p.t / (p.hk ? 27 : 19)); an = z < 0.86 ? 'sfcl' : 'sffl'; rot = (p.hk ? f : -f) * 6.283 * z * (2 - z); sp = 1; } else { an = p.vy > 1 ? 'sfju' : 'sffl'; rot = -f * 0.12; } sy = 1 + Math.min(0.12, Math.abs(p.vy) * 0.008); sx = 1 - Math.min(0.08, Math.abs(p.vy) * 0.005); }
    else if (st === 'back') { an = 'sfbk'; rot = f * 0.3 * Math.max(0, 1 - p.t / 22); } else if (st === 'dive0') { an = 'sfcl'; rot = f * 0.45; sx = 1.06; sy = 0.92; } else if (st === 'dive') { an = 'sfdv'; rot = f * Math.atan2(c.dx, c.dy); sx = 0.88; sy = 1.2; }
    else if (st === 'land') { an = 'land'; sx = 1 + 0.16 * Math.max(0, 1 - p.t / 7); sy = 1 - 0.2 * Math.max(0, 1 - p.t / 7); rt = 1.2; } else if (st === 'dash0') { an = 'sfdw'; rot = f * 0.18; sx = 1.12; sy = 0.86; } else if (st === 'dash') { an = 'sfds'; rot = -f * 0.52; sx = 0.94; sy = 1.12; } else if (st === 'dashr') { an = 'sfds'; rot = -f * 0.52 * Math.max(0, 1 - p.t / 8); } else if (st === 'duck') { an = 'sfdk'; sx = 1.12; sy = 0.82; }
    else if (st === 'hurt') { an = 'sfhu'; const g = 27, T = (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * g * p.y))) / g * 60, z = p.t / Math.max(1, p.t + T), d = p.vx >= 0 ? 1 : -1; rot = -d * (Math.abs(p.vx) > 5.8 || p.sl ? 6.283 : 0.7 * Math.sin(z * 3.14) / Math.max(z, 0.01)) * z; sp = 1; }
    else if (st === 'stun') { an = 'sfst'; rt = 1; rot = Math.sin(now * 0.006) * 0.1; } else if (st === 'ko') { an = 'ko'; rt = 1; if (p.y > 0.2) rot = 0; }
    else if (st === 'sup') { const t = p.t, k2 = c.sup, fr = s.fz > 0 && s.fw === i; if (fr) { an = 'sfpw'; rt = 1; sx = sy = 1 + 0.05 * Math.sin(now * 0.05); } else if (k2 === 'slam') { an = t < 25 ? 'sfup' : 'sfsm'; rot = t < 25 ? f * 0.2 : -f * 0.35; if (t >= 25) { sx = 0.88; sy = 1.18; } } else if (k2 === 'rush') { an = t < 12 ? 'sfdw' : 'sfdv'; rot = t < 12 ? f * 0.25 : f * 1.36; if (t >= 12) { sx = 0.86; sy = 1.26; } } else if (k2 === 'twist') { an = 'sfsp'; ry = f + p.t * 0.9; sp = 1; } else if (k2 === 'rain') { an = 'throw'; rt = 1.6; } else if (k2 === 'drop') { an = t < 10 ? 'sfju' : 'sfdv'; hide = p.sf === 9 ? 1 : 0; sx = 0.86; sy = 1.24; } else { an = 'sfpw'; } }
    if (s.ov === i && st !== 'idle' && p.y <= 0 && s.k - s.ok > 40) { an = 'cheer'; rot = 0; }
    const e = Math.min(1, dt * 26); let d = rot - v.rot; if (sp) v.rot = rot; else { d = Math.atan2(Math.sin(d), Math.cos(d)); v.rot += d * e; if (Math.abs(v.rot) > 6.283) v.rot %= 6.283; } if (st === 'sup' && c.sup === 'twist' && !(s.fz > 0)) v.ry = ry; else { let g = ry - v.ry; g = Math.atan2(Math.sin(g), Math.cos(g)); v.ry += g * Math.min(1, dt * 18); }
    v.sq += (0 - v.sq) * Math.min(1, dt * 11); v.pq += (0 - v.pq) * Math.min(1, dt * 14); v.fl = Math.max(0, v.fl - dt * 8); sx *= 1 - v.sq * 0.12 + v.pq * 0.05; sy *= 1 + v.sq * 0.16 - v.pq * 0.08; v.sx += (sx - v.sx) * e; v.sy += (sy - v.sy) * e; v.b += (sfBig(p) - v.b) * Math.min(1, dt * 12);
    if (v.an !== an) { v.an = an; v.t = lost ? 9 : 0; v.nw = 1; } v.st = st; v.f = f; v.rt = rt; v.hide = hide; v.sd = s.fz > 0 && !(s.fw === i) ? 0.12 : w.koT && now - w.koT < 850 ? 0.45 : 1; v.t += dt * rt * v.sd; v.p = p;
  }
  function sfCam(G, W, H, dt, now) { // 镜头：两个人都看得到，打到精彩的地方推近
    const w = sf, [a, b] = w.v, s = w.L.N.s, P = s.p, tp = i => (P[i].st === 'sup' && P[i].sf === 9 ? 0 : w.v[i].y + 1.9 * w.v[i].b), land = W > H, gf = land ? 0.8 : 0.7, dist = Math.abs(a.x - b.x), top = Math.max(tp(0), tp(1)), asp = W / H; w.zm += (1 - w.zm) * Math.min(1, dt * (w.koT ? 1.1 : 2.6)); w.shake = Math.max(0, w.shake - dt * 2.6);
    const cine = s.fz > 0 && s.fw >= 0, wd = clamp(dist + 2.9, land ? 7.5 : 4.9, land ? 13 : 10.4); let Hm = Math.max(wd / asp, (top + (land ? 1.5 : 2.4)) / gf, land ? 5.4 : 7.4) / (cine ? 1.35 : w.zm), cx = (a.x + b.x) / 2; if (!cine) Hm = Math.max(Hm, (dist + 2.8) / asp); if (cine) cx = w.v[s.fw].x * 0.7 + cx * 0.3; else if (w.koT && s.ov >= 0) cx = cx * 0.7 + w.v[1 - s.ov].x * 0.3;
    const hw = Hm * asp / 2, lim = Math.max(0, SF.X + 1.6 - hw); cx = clamp(cx, -lim, lim); const c = w.cam || (w.cam = { x: cx, h: Hm, g: gf }), e = 1 - Math.pow(0.0009, dt); c.x += (cx - c.x) * e; c.h += (Hm - c.h) * (Hm > c.h ? 1 - Math.pow(0.00002, dt) : 1 - Math.pow(0.06, dt)); c.g = gf;
    const k = w.shake * w.shake * 0.16, m = H / c.h, ox = Math.sin(now * 0.083) * k, oy = Math.cos(now * 0.107) * k, cy = (gf - 0.5) * c.h + oy, x0 = c.x + ox; return { W, H, m, cx: x0, cy, Hm: c.h, X: x => W / 2 + (x - x0) * m, Y: y => H / 2 - (y - cy) * m };
  }

  // ── 动作（夸张、有前后压缩；整个人的旋转在 sfLook）──
  function sfAnims() {
    if (typeof CHX_AN !== 'object' || CHX_AN.sfgd) return; const two = (p, x, y, z, e = 0.7) => { p.Lx = p.Rx = x; p.Ly = p.Ry = y; p.Lz = p.Rz = z; p.Le = p.Re = e; }, ft = (p, a, b, c, d, e, g) => { p.Fz = a; p.Fy = b; p.Fp = c; p.Gz = d; p.Gy = e; p.Gp = g; };
    CHX_AN.sfgd = { d: 0.5, loop: 1, m: 'focus', f(p, k) { const b = Math.sin(k * chxTau), h = Math.max(0, b); p.y = h * 0.022; p.hy = -0.055 + b * 0.014; p.sq = 1 + b * 0.025; p.ca = 0.17; p.na = 0.02; p.hb = -0.32; p.cb = -0.3; p.Lx = -0.18; p.Ly = 0.02 + b * 0.06; p.Lz = 0.95; p.Rx = 0; p.Ry = -0.12 - b * 0.05; p.Rz = 0.68; p.Le = p.Re = 0.9; p.st = 0.12; p.Fz = 0.12; p.Fx = 0.02; p.Gz = -0.11; p.Gx = 0.03; p.Gw = 0.6; p.Gp = 0.35 * h; p.Fp = 0.2 * h; p.ea = -0.15; p.ta = b * 0.2; } };
    CHX_AN.sftd = { d: 0.9, loop: 1, m: 'hurt', f(p, k, t, d) { CHX_AN.sfgd.f(p, k, t, d); const b = Math.sin(k * chxTau); p.y = 0; p.hy = -0.075; p.ca = 0.36 + b * 0.05; p.na = 0.12 - b * 0.06; p.Ly = -0.3 + b * 0.05; p.Ry = -0.42 + b * 0.05; p.sq = 1 + b * 0.03; } };
    CHX_AN.sftn = { d: 0.42, loop: 1, m: 'smug', f(p, k, t, d) { CHX_AN.sfgd.f(p, k, t, d); const s = Math.sin(k * chxTau); p.Rx = -0.05; p.Ry = 0.22 + s * 0.1; p.Rz = 1; p.Re = 0.5 + s * 0.4; p.nc = 0.16; p.hy = -0.03; } }; // 招手：来啊
    CHX_AN.sfju = { d: 0.24, m: 'wow', f(p, k) { const u = chxKf(k, [0, 0, 0.6, 1]); p.sq = chxKf(k, [0, 0.8, 0.35, 1.14, 1, 1.05]); two(p, 0.45, chxLp(-0.6, 0.72, u), 0.35, 0.8); p.st = 0.25 * u; p.ca = 0.1; p.na = -0.2; ft(p, 0.13 * u, 0.2 * u, 0.5, -0.06 * u, 0.1 * u, 0.9); } };
    CHX_AN.sffl = { d: 0.5, loop: 1, m: 'focus', f(p, k) { const s = Math.sin(k * chxTau); two(p, 0.85, 0.42 + s * 0.16, -0.05, 0.8); p.st = 0.2; p.ca = 0.16; p.na = 0.22; p.sq = 1.04; ft(p, 0.12, 0.13, 0.3, -0.06, 0.03 + s * 0.02, 0.8); p.ta = 0.8; p.ea = 0.4; } };
    CHX_AN.sfcl = { d: 0.2, m: 'focus', f(p, k) { const u = chxKf(k, [0, 0.4, 0.5, 1]); p.ca = 0.75 * u; p.ha = 0.3 * u; p.na = 0.55 * u; two(p, 0.12, -0.5, 0.75 * u, 0.6); ft(p, 0.17 * u, 0.22 * u, 0.4, 0.13 * u, 0.2 * u, 0.4); p.sq = 0.94; p.ta = -0.5; } };
    CHX_AN.sfdv = { d: 0.18, m: 'angry', f(p, k) { const u = chxKf(k, [0, 0, 0.45, 1]); p.Gz = 0.05 * u; p.Gy = -0.05 * u; p.Gp = -0.15; p.Gx = 0; p.Fz = 0.17 * u; p.Fy = 0.23 * u; p.Fp = 0.5; p.ha = -0.12 * u; p.ca = 0.12; p.na = 0.42 * u; p.cb = 0.3 * u; p.Lx = 0.7; p.Ly = 0.62 * u; p.Lz = -0.5 * u; p.Rx = 0.8; p.Ry = 0.1; p.Rz = -0.6 * u; p.Le = p.Re = 0.35; p.st = 0.35; p.sq = 1.05; p.ta = 1; p.ea = 0.6; } };
    CHX_AN.sfdw = { d: 0.12, m: 'angry', f(p, k) { const u = chxKf(k, [0, 0.2, 0.6, 1]); p.hy = -0.12 * u; p.ha = 0.35 * u; p.ca = 0.45 * u; p.na = -0.25 * u; two(p, 0.5, -0.35, -0.75 * u, 0.6); p.Fz = 0.12; p.Gz = -0.13; p.Gw = 0.5; p.sq = 0.95; } };
    CHX_AN.sfds = { d: 0.16, m: 'angry', f(p, k) { const u = chxKf(k, [0, 0.2, 0.5, 1]); p.hy = -0.05; p.hb = -0.75 * u; p.cb = -0.45 * u; p.ca = 0.22; p.na = -0.12; p.nb = 0.7 * u; p.Lx = 0.1; p.Ly = -0.12; p.Lz = 0.62; p.Le = 1.3; p.Rx = 0.45; p.Ry = -0.2; p.Rz = -0.85 * u; p.Re = 0.5; ft(p, 0.2 * u, 0.06 * u, -0.3, -0.24 * u, 0.13 * u, 1.1); p.st = 0.3; p.ta = 0.9; p.ea = 0.4; } };
    CHX_AN.sfbk = { d: 0.22, m: 'wow', f(p, k) { const u = chxKf(k, [0, 0.3, 0.4, 1]); p.ca = -0.12 * u; p.na = 0.2; two(p, 0.5, 0.05, 0.85 * u, 0.6); ft(p, 0.2 * u, 0.14 * u, -0.4, 0.04, 0.05 * u, 0.6); p.sq = 1.03; p.ta = -0.6; } };
    CHX_AN.sfdk = { d: 0.14, m: 'focus', f(p, k) { const u = chxKf(k, [0, 0.3, 0.6, 1]); p.hy = -0.16 * u; p.ha = 0.25 * u; p.ca = 0.45 * u; p.na = -0.35 * u; two(p, 0.05, 0.3 * u, 0.85, 1.1); p.Fz = 0.1; p.Gz = -0.08; p.Fx = p.Gx = 0.03; p.Fw = p.Gw = 0.4; } };
    CHX_AN.sfhu = { d: 0.16, m: 'hurt', f(p, k) { const u = chxKf(k, [0, 0.5, 0.5, 1]); p.ca = 0.45 * u; p.ha = 0.35 * u; p.na = -0.5 * u; p.nc = 0.2; p.Lx = 0.55; p.Ly = 0.35 * u; p.Lz = 0.8 * u; p.Rx = 0.7; p.Ry = 0.1; p.Rz = 0.7 * u; p.Le = p.Re = 0.4; p.st = 0.4; ft(p, 0.24 * u, 0.2 * u, -0.5, 0.18 * u, 0.12 * u, -0.4); p.Fx = p.Gx = 0.03; p.ta = 0.9; p.ea = 0.8; } };
    CHX_AN.sfst = { d: 1.1, loop: 1, m: 'ko', f(p, k) { const s = Math.sin(k * chxTau), c = Math.cos(k * chxTau); p.hx = s * 0.045; p.hy = -0.06; p.cc = s * 0.2; p.ca = 0.16 + c * 0.1; p.nc = -s * 0.34; p.na = 0.24 + c * 0.18; p.Lx = p.Rx = 0.35; p.Ly = -0.62 + s * 0.14; p.Ry = -0.62 - s * 0.14; p.Lz = 0.4; p.Rz = 0.3; p.Le = p.Re = 0.2; p.Fx = p.Gx = 0.04; p.Fw = p.Gw = 0.35; p.ea = 0.6; } };
    CHX_AN.sfpw = { d: 0.16, loop: 1, m: 'angry', f(p, k) { const s = Math.sin(k * chxTau); p.hx = s * 0.008; p.hy = -0.08; p.ca = -0.16; p.na = -0.12; p.Lx = 0.72; p.Ly = -0.3 + s * 0.03; p.Lz = 0.35; p.Rx = 0.72; p.Ry = -0.3 - s * 0.03; p.Rz = 0.35; p.Le = p.Re = 1.1; p.st = 0.35; p.Fx = p.Gx = 0.05; p.Fw = p.Gw = 0.5; p.sq = 1.03; p.ta = 0.8; p.ea = -0.4; } };
    CHX_AN.sfup = { d: 0.3, m: 'angry', f(p, k) { const u = chxKf(k, [0, 0, 0.5, 1]); two(p, 0.05, chxLp(-0.6, 0.85, u), -0.2 * u + 0.1, 0.7); p.st = 0.45 * u; p.ca = -0.3 * u; p.na = -0.1; ft(p, 0.1 * u, 0.16 * u, 0.6, -0.12 * u, 0.12 * u, 1); p.sq = 1.05; } };
    CHX_AN.sfsm = { d: 0.14, m: 'angry', f(p, k) { const u = chxKf(k, [0, 0, 0.6, 1]); two(p, 0.02, chxLp(0.85, -0.25, u), 0.95, 0.2); p.st = 0.35; p.ca = 0.6 * u; p.na = 0.1; ft(p, 0.06, 0.2, 0.6, -0.08, 0.22, 1); p.sq = 1.04; } };
    CHX_AN.sfsp = { d: 0.4, loop: 1, m: 'angry', f(p, k) { two(p, 1, 0.08, 0, 0.1); p.st = 0.4; p.hy = -0.05; p.Fx = p.Gx = 0.05; p.ca = 0.05; p.ta = 0.9; } };
  }
  const sfCrowd = G => { const l = (G.queue || []).filter(id => !G.pair.includes(id) && P().some(p => p.id === id)).slice(0, 7), n = l.length; const kk = who => { const d = chxOf(who); return d && d.id; }, used = new Set([...G.pair, ...l].map(kk)); for (let j = 0; l.length < 7 && j < 90; j++) { const w = '路人' + j; if (j > 60 || !used.has(kk(w))) { used.add(kk(w)); l.push(w); } } const slot = [3, 2, 4, 1, 5, 0, 6]; return l.map((id, i) => ({ id, me: i < n, x: (slot[i] - 3) * 1.42 + Math.sin(i * 7.3) * 0.16, z: -2.75 - (slot[i] % 2) * 0.5 })); };

  // ── 3D：夜里的老街 ──
  function sfOff3() { const r = sf && sf.r3; if (!r) return; sf.r3 = null; try { r.men.forEach(c => c.a.dispose()); r.crowd.forEach(c => c.a.dispose()); r.own.forEach(o => o.dispose()); r.fx.dispose && r.fx.dispose(); if (r.W) r.W.dispose(); r.renderer.dispose(); r.renderer.domElement.remove(); } catch (e) { console.error(e); } }
  const sfTex = (keep, w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t; };
  function sfBurst(x, S) { // 爆星：外面黄、里面白、深色边
    const st = (R, r, n, c, s) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + 0.12, q = i % 2 ? r : R * (0.82 + 0.18 * Math.sin(i * 5.3)); x.lineTo(S / 2 + Math.cos(a) * q, S / 2 + Math.sin(a) * q); } x.closePath(); if (s) { x.lineWidth = s; x.lineJoin = 'round'; x.strokeStyle = '#2a1b3d'; x.stroke(); } x.fillStyle = c; x.fill(); }; st(S * 0.47, S * 0.23, 11, '#ff8a3c', S * 0.035); st(S * 0.38, S * 0.19, 11, '#ffd43b'); st(S * 0.26, S * 0.13, 11, '#fffbe8');
  }
  function sfWaveArt(x, W, H) { x.lineJoin = 'round'; const p = (k, c, s) => { x.beginPath(); x.moveTo(W * (0.5 - 0.46 * k), H * 0.97); x.quadraticCurveTo(W * 0.5, H * (0.95 - 0.35 * k), W * (0.5 + 0.02 * k), H * (0.95 - 0.86 * k)); x.quadraticCurveTo(W * (0.5 + 0.44 * k), H * (0.95 - 0.8 * k), W * (0.5 + 0.38 * k), H * (0.95 - 0.42 * k)); x.quadraticCurveTo(W * (0.5 + 0.2 * k), H * (0.95 - 0.55 * k), W * (0.5 + 0.44 * k), H * 0.97); x.closePath(); if (s) { x.lineWidth = s; x.strokeStyle = '#2a1b3d'; x.stroke(); } x.fillStyle = c; x.fill(); }; p(1, '#ff7a3c', 9); p(0.8, '#ffb23c'); p(0.55, '#fff0b8'); }
  function sfSlipGeo(T) { const s = new T.Shape(); s.moveTo(-0.17, -0.42); s.bezierCurveTo(-0.2, -0.62, 0.2, -0.62, 0.17, -0.42); s.bezierCurveTo(0.13, -0.1, 0.24, 0.1, 0.22, 0.35); s.bezierCurveTo(0.2, 0.62, -0.2, 0.62, -0.22, 0.35); s.bezierCurveTo(-0.24, 0.1, -0.13, -0.1, -0.17, -0.42); return new T.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 8 }); }
  function* sf3InitG() {
    const w = sf, T = THREE, G = sfGet(); if (!G) return; let rd; try { rd = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { w.no3d = 1; return; } w.mkR = rd; rd.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); yield;
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.5, 220), own = [], keep = o => (own.push(o), o), r = { renderer: rd, scene: sc, cam, own, men: [], crowd: [], pops: [], T }, T0 = WK_THEMES.market, th = { ...T0, wet: 0, sun: { ...T0.sun, c: '#ffe9d2', i: 1.75 }, hemi: ['#c9c2ff', '#e08aa0', 1.75] }, I = []; yield;
    for (let i = -3; i <= 3; i++) I.push(['shophouse', i * 4.75, -10.2, 0, { seed: 4 + i }]);
    for (const [x, s] of [[-7.4, 2], [-3.4, 5], [3.5, 3], [7.5, 7]]) I.push(['stall', x, -6.1, 0, { seed: s }]);
    for (const x of [-9, -4.5, 0, 4.5, 9]) I.push(['bulbs', x, -4.4, 0, { y: 4.7 + (Math.abs(x) === 4.5 ? 0.25 : 0), len: 4.8, seed: 3 }]);
    I.push(['lamppost', -5.6, -3.9, 0.2, {}], ['lamppost', 5.6, -3.9, 2.9, {}], ['lanternstand', -6.9, -2.9, 0.3, {}], ['lanternstand', 6.9, -2.9, -0.3, {}], ['parasol', 0.2, -5.4, 0, { seed: 2 }], ['foldtable', 0.2, -5.4, 0.1, {}], ['powerpole', -9.4, -7.6, 0, {}], ['wires', -4.5, -7.6, 0, { y: 6.4, len: 9.8 }], ['wires', 5.2, -7.6, 0, { y: 6.4, len: 9.8 }], ['scooter', 9, -4.2, 1.3, { seed: 2 }], ['planter', -8.6, -4.6, 0, {}]);
    for (const d of [-1, 1]) I.push(['crate', d * 5.2, 0.1, d * 0.12, { seed: 1 }], ['crate', d * 5.18, 0.1, -d * 0.16, { y: 0.67, seed: 2 }], ['crate', d * 5.9, -0.3, 0.3, { seed: 3 }], ['barrel', d * 5.75, 0.75, 0, { seed: 2 + d }], ['fruitbox', d * 5.2, 0.1, d * 0.1, { y: 1.34, seed: 2 + d }], ['cone', d * 4.85, 1.5, 0, {}]);
    I.push(['gastank', -6.7, 0.3, 0, {}], ['trashcan', 6.7, 0.2, 0, {}], ['manhole', 1.7, 2.6, 0, {}], ['cat', -3.1, 2.9, 0.6, { seed: 1 }], ['plasticstool', 4.1, 3.1, 0.4, { seed: 1 }], ['plasticstool', -4.8, 3.3, 0.9, { seed: 2 }]);
    r.W = yield* wkMapG(sc, rd, th, { seed: 11, size: 30, items: I, belt: false, shadowR: 9, ground: { w: 46, d: 40 } }); { const gr = r.W.ground.children.find(m => m.name === 'wkgr'); if (gr) hidThinGround(gr, 7); } /* 平的地：颜色一样的格子合起来（躲猫猫那个），看起来一样，少几千个三角形 */ yield;
    const M = (o, add) => keep(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, ...(add ? { blending: T.AdditiveBlending } : {}), ...o }));
    { // 地上用粉笔画的场子
      const t = sfTex(keep, 1024, 256, (x, W, H) => { const R = rng32(5); x.strokeStyle = 'rgba(255,240,214,.8)'; x.lineCap = 'round'; for (let k = 0; k < 3; k++) { x.lineWidth = 7 - k * 2; x.globalAlpha = 0.5; x.beginPath(); x.ellipse(W / 2 + R() * 5, H / 2 + R() * 4, W * 0.47, H * 0.42, 0, 0, 7); x.stroke(); } x.setLineDash([16, 12]); x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2, H * 0.1); x.lineTo(W / 2, H * 0.9); x.stroke(); }), m = new T.Mesh(keep(new T.PlaneGeometry(10.2, 3.3)), M({ map: t, opacity: 0.5 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.012, 0.1); m.renderOrder = 1; sc.add(m);
      const gl = sfTex(keep, 128, 128, (x, S) => { const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }), gp = keep(new T.PlaneGeometry(1, 1)); for (const [a, b, w0, h0, c, o] of [[0, 0.1, 13, 4.4, 0xffc890, 0.42], [-5, 2.6, 5, 2.6, 0xff7a9a, 0.3], [-1.6, 3.4, 4.2, 2.4, 0xffb45a, 0.3], [2.2, 2.8, 4.6, 2.3, 0x7ac8ff, 0.26], [5.4, 3.3, 4.6, 2.5, 0xffa05a, 0.3], [0.4, 5.2, 4, 2, 0xff7a9a, 0.24]]) { const q = new T.Mesh(gp, M({ map: gl, color: c, opacity: o }, 1)); q.rotation.x = -Math.PI / 2; q.scale.set(w0, h0, 1); q.position.set(a, 0.01, b); q.renderOrder = 1; sc.add(q); } // 地上的光：灯照下来、摊子的颜色
      const dm = new T.Mesh(gp, M({ color: 0x23124f, opacity: 0.29 })); dm.scale.set(60, 40, 1); dm.position.set(0, 18, -1.7); dm.renderOrder = 3; sc.add(dm); } // 后面压暗一点，打架的两个人才跳出来
    yield; r.fx = wkFx(sc, { max: 240 }); yield;
    const pop = M({ map: sfTex(keep, 256, 256, (x, S) => sfBurst(x, S)), depthTest: false }), pg = keep(new T.PlaneGeometry(1, 1)); for (let i = 0; i < 4; i++) { const m = new T.Mesh(pg, pop); m.visible = false; m.renderOrder = 32; sc.add(m); r.pops.push({ m, t: 9, s: 1 }); }
    const tt = sfTex(keep, 256, 64, (x, W, H) => { const R = rng32(9); for (let i = 0; i < 15; i++) { const y = R() * H, h = 2 + R() * 7, a = R() * W * 0.4, g = x.createLinearGradient(a, 0, W, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.95)'); x.fillStyle = g; x.fillRect(a, y, W - a, h); } const e = x.createLinearGradient(0, 0, 0, H); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.3, 'rgba(0,0,0,0)'); e.addColorStop(0.7, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = e; x.fillRect(0, 0, W, H); }), tg = keep(new T.PlaneGeometry(1, 1)); tg.translate(-0.5, 0, 0);
    const rg = keep(new T.RingGeometry(0.6, 0.86, 40)), sg = (() => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 5 * Math.PI, q = i % 2 ? 0.07 : 0.15; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } return keep(new T.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false })); })(), sm = wkMat(0xffd43b); yield;
    for (let i = 0; i < 2; i++) { r.men.push(sf3Man(r, G, i, { tg, tt, rg, sg, sm, M })); yield; }
    r.wv = [0, 1, 2, 3].map(() => { const m = new T.Mesh(pg, r.wvM || (r.wvM = M({ map: sfTex(keep, 256, 200, sfWaveArt) }))); m.visible = false; m.renderOrder = 20; sc.add(m); return m; });
    r.tw = [0, 1].map(() => { const g = new T.Group(), a = M({ map: tt, color: 0x8fdcff, opacity: 0.42 }, 1), b = M({ color: 0xf2fdff, opacity: 0.95 }), b2 = M({ color: 0x4fb4e8, opacity: 0.9 }); for (let k = 0; k < 6; k++) { const R = 0.2 + k * 0.12, m = new T.Mesh(keep(new T.TorusGeometry(R, 0.055 + k * 0.012, 6, 26, 4.9)), k % 2 ? b2 : b); m.rotation.order = 'YXZ'; m.rotation.x = Math.PI / 2 + 0.22; m.position.y = 0.2 + k * 0.5; m.rotation.z = k * 1.3; g.add(m); } const c = new T.Mesh(keep(new T.CylinderGeometry(0.95, 0.2, 3, 20, 1, true)), a); c.position.y = 1.5; g.add(c); g.visible = false; g.traverse(o => (o.renderOrder = 21)); sc.add(g); return g; });
    const slg = keep(sfSlipGeo(T)), stp = keep(new T.TorusGeometry(0.19, 0.045, 6, 14, Math.PI)); r.slp = [0, 1, 2, 3, 4, 5].map(k => { const g = new T.Group(), a = new T.Mesh(slg, wkMat([0x3f9be0, 0xff6f91][k % 2])), b = new T.Mesh(stp, wkMat(0xfff4dc)); b.position.set(0, 0.14, 0.12); b.rotation.x = Math.PI / 2 - 0.2; b.rotation.order = 'XYZ'; a.castShadow = true; g.add(a, b); g.visible = false; sc.add(g); return g; }); r.shd = [0, 1, 2, 3, 4, 5].map(() => { const m = new T.Mesh(rg, r.shM || (r.shM = M({ color: 0xff4a4a, opacity: 0.8 }))); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.visible = false; m.renderOrder = 2; sc.add(m); return m; }); yield;
    for (const c of sfCrowd(G)) { const a = chx3(c.id, { h: 1.7, ring: c.me && !isBot(c.id) ? pcolor(c.id) : false, lod: 1, team: null }); a.g.position.set(c.x, 0, c.z); a.g.rotation.y = -c.x * 0.09; sc.add(a.g); r.crowd.push({ a, id: c.id, me: c.me, x: c.x, z: c.z, t: Math.abs(Math.sin(c.x * 9)) * 2, an: '' }); yield; }
    rd.jkSoft().domElement.className = 'sf3d'; if (sf !== w) return; w.r3 = r; const cv = $('#sfcv'); if (cv) cv.insertBefore(rd.domElement, cv.firstChild);
  }
  function sf3Man(r, G, i, k) {
    const T = r.T, id = G.pair[i], a = chx3(id, { h: SF.H, even: true, ring: pcolor(id) }), g = new T.Group(), n = new T.Group(); a.g.position.y = -SF.H / 2; n.add(a.g); g.add(n); r.scene.add(g); const hd = new T.Group(); hd.scale.setScalar(a.g.children[0].scale.x); if (a.meshes.ring) hd.add(a.meshes.ring); r.scene.add(hd); // 脚下的圈留在地上，人怎样翻都不会跟着转
    const tr = new T.Mesh(k.tg, k.M({ map: k.tt, color: new T.Color(SF_CH[sf.C.ch[i]].c), opacity: 0 }, 1)); tr.renderOrder = 18; tr.visible = false; r.scene.add(tr); const au = new T.Mesh(k.rg, k.M({ color: 0xffd45a, opacity: 0.8 }, 1)); au.rotation.x = -Math.PI / 2; au.position.y = 0.025; au.visible = false; au.renderOrder = 2; r.scene.add(au);
    const st = new T.Group(); for (let j = 0; j < 4; j++) { const m = new T.Mesh(k.sg, k.sm); m.position.set(Math.cos(j * 1.571) * 0.42, 0, Math.sin(j * 1.571) * 0.42); st.add(m); } st.visible = false; r.scene.add(st); return { id, a, g, n, hd, tr, au, st, an: '', tl: 0 };
  }
  function sf3Pop(r, x, y, s) { const p = r.pops.reduce((a, b) => (a.t > b.t ? a : b)); p.t = 0; p.s = s; p.m.position.set(x, y, 0.7); p.m.rotation.z = Math.random() * 6; }
  function sf3Draw(G, q, dt, raw, n, now) {
    const w = sf, r = w.r3, T = r.T, s = w.L.N.s, el = r.renderer.domElement; if (r.W0 !== q.W || r.H0 !== q.H) { r.W0 = q.W; r.H0 = q.H; r.renderer.setSize(q.W, q.H, false); r.cam.aspect = q.W / q.H; r.cam.updateProjectionMatrix(); }
    if (wkAuto(r.W, r.renderer, raw) === '2d' && !window.__sfKeep3d) { fx.toast && fx.toast('手机有点慢，换成平面画面'); sfOff3(); w.no3d = 1; return; }
    const D = q.Hm / 2 / Math.tan(17 * Math.PI / 180); r.cam.position.set(q.cx, q.cy, D); r.cam.rotation.set(0, 0, 0); const cine = s.fz > 0 && s.fw >= 0;
    r.men.forEach((c, i) => {
      const v = w.v[i], p = v.p, b = v.b, H = SF.H / 2; if (!p) return; c.g.visible = !v.hide; c.g.position.set(v.x, v.y + H * v.sy * b, v.st === 'dive' || v.st === 'dash' || v.st === 'sup' ? 0.12 : 0); c.g.rotation.z = v.rot; c.g.scale.set(v.sx * b, v.sy * b, v.sx * b); c.n.rotation.y = v.ry;
      if (v.nw || c.an !== v.an) { v.nw = 0; c.an = v.an; const lp = CHX_AN[v.an] && CHX_AN[v.an].loop; c.a.set(v.an, lp ? undefined : { t: v.t > 5 ? 9 : 0 }); } if (v.fl >= 0.99) c.a.flash('#ffffff', 0.12); c.a.tick(Math.min(0.09, dt * v.rt * v.sd));
      const k = 1 / (1 + v.y * 0.25); c.hd.position.set(v.x, 0.012, 0); c.hd.visible = !v.hide; if (c.a.meshes.ring) c.a.meshes.ring.scale.x = c.a.meshes.ring.scale.z = k * b;
      const fast = !cine && (v.st === 'dive' || v.st === 'dash' || (v.st === 'sup' && (v.an === 'sfdv' || v.an === 'sfsm')) || (v.st === 'hurt' && p.t < 9)); c.tl += ((fast ? 1 : 0) - c.tl) * Math.min(1, dt * (fast ? 30 : 12)); c.tr.visible = c.tl > 0.03 && !v.hide; if (c.tr.visible) { const V = Math.hypot(p.vx, p.vy) || 1; if (fast) c.ra = Math.atan2(p.vy, p.vx); c.tr.position.set(v.x, v.y + H * b, -0.12); c.tr.rotation.z = c.ra || 0; c.tr.scale.set(Math.min(3.4, 0.9 + V * 0.13) * c.tl, 1.35 * b, 1); c.tr.material.opacity = 0.85 * c.tl; }
      c.au.visible = p.mt >= 100 && s.ov < 0 && !v.hide; if (c.au.visible) { const z = 1.05 + 0.12 * Math.sin(now * 0.012); c.au.position.x = v.x; c.au.scale.setScalar(z * b); c.au.material.opacity = 0.55 + 0.3 * Math.sin(now * 0.012); if (now - (c.sp || 0) > 170) { c.sp = now; r.fx.spark(v.x, 0.3, 0.2, { n: 1, c: 0xffd45a }); } }
      c.st.visible = v.st === 'stun'; if (c.st.visible) { c.st.position.set(v.x, v.y + 2.12, 0.25); c.st.scale.setScalar(1.45); c.st.rotation.y = now * 0.006; c.st.rotation.x = 0.25; } });
    let a = 0, t2 = 0, l = 0; const fr = (s.fz > 0 ? 0 : Math.min(1, w.L.acc)) / 60; r.wv.forEach(m => (m.visible = false)); r.tw.forEach(m => (m.visible = false)); r.slp.forEach(m => (m.visible = false)); r.shd.forEach(m => (m.visible = false));
    for (const z of s.pr) { if (z.k === 'wave' && r.wv[a]) { const m = r.wv[a++], g = Math.min(1, z.t / 6) * Math.min(1, (56 - z.t) / 10); m.visible = true; m.scale.set(1.5 * z.d * g, 1.25 * g, 1); m.position.set(z.x + z.d * 10.5 * fr, 0.6 * g, 0.3); if (n && z.t % 3 === 0) r.fx.dust(z.x, 0, 0.2, { n: 2 }); } else if (z.k === 'twist' && r.tw[t2]) { const g = r.tw[t2++], u = Math.min(1, z.t / 10); g.visible = true; g.position.set(z.x + z.d * 6.6 * fr, 0, 0.1); g.scale.set(u, u, u); g.children.forEach((m, k) => { if (k < 6) m.rotation.z += dt * (15 - k); else m.rotation.y += dt * 12; }); if (n && z.t % 4 === 0) r.fx.smoke(z.x, 0.1, 0, { n: 2, s: 0.6, c: 0xd8e8ff }); } else if (z.k === 'slip' && r.slp[l]) { const g = r.slp[l], d = r.shd[l++]; g.visible = z.t < 200 && z.y > 0; g.position.set(z.x, z.y - 13.5 * fr + 0.4, 0.2); g.rotation.set(0.5, z.t * 0.12, z.t * 0.16); d.visible = g.visible; d.position.x = z.x; d.scale.setScalar(0.75 - Math.min(0.35, z.y * 0.05)); } }
    [0, 1].forEach(i => { const p = s.p[i], d = r.shd[5 - i]; if (p.st === 'sup' && p.sf === 9) { d.visible = true; d.position.x = p.x; d.scale.setScalar(1.05 + 0.15 * Math.sin(now * 0.03)); } });
    for (const p of r.pops) { p.t += w.pz ? dt * 0.12 : dt; const u = p.t / 0.2; p.m.visible = u < 1; if (u < 1) { const k = p.s * 1.9 * (u < 0.35 ? 0.5 + u * 1.7 : 1.1 - (u - 0.35) * 0.9); p.m.scale.set(k, k, 1); } }
    const hot = now < w.hot || G.ph !== 'fight'; r.crowd.forEach((c, i) => { const an = hot ? (i % 3 ? 'cheer' : 'wave') : ['idle', 'cheer', 'idle', 'wave', 'idle', 'dance1', 'idle'][i % 7]; if (an !== c.an) { c.an = an; c.a.set(an); } c.a.g.position.y = 0; if (!cine) c.a.tick(dt * (hot ? 1.25 : 0.9)); });
    if (G.ph === 'over' && fx.once('sfCf:' + w.key)) r.fx.confetti(q.cx, 2.6, 0.6, { n: 44 }); r.W.tick(cine ? 0 : dt, r.cam); r.W.focus(q.cx, 0); r.fx.tick(cine || w.pz ? dt * 0.12 : dt); r.renderer.render(r.scene, r.cam);
  }

  // ── 平面版的老街（黄昏）：远的天空和楼、近的店屋和路 ──
  const SFB = { X: -260, Y: -700, W: 1520, H: 1640, G: 452 }; // 近的那层盖住世界哪里；G = 店屋的地面
  function sfFarArt(x, w, h) {
    bgkSky(x, w, h, [0, '#3a2a86', 0.3, '#7d4bb0', 0.52, '#e0688f', 0.7, '#ff9d6e', 0.84, '#ffd58c', 1, '#ffe3a8'], { stars: 46, seed: 4, sun: [w * 0.62, h * 0.72, 46, '#ffd27a'] });
    for (const [a, b, s, c, d] of [[0.16, 0.36, 46, '#ff9f9a', '#a35bb5'], [0.5, 0.2, 34, '#c77fcf', '#6b459f'], [0.84, 0.42, 58, '#ffb79a', '#c46aa6'], [0.36, 0.55, 30, '#ffd0a0', '#e88a8e']]) bgkCloud(x, w * a, h * b, s, c, d);
    bgkCity(x, w, h, h * 0.16, h * 0.4, '#a05a9c', '#ffd98a', 11, { w: 74 }); x.fillStyle = bgkG(x, 0, h * 0.6, 0, h, 0, 'rgba(255,170,130,0)', 1, 'rgba(255,190,140,.55)'); x.fillRect(0, h * 0.6, w, h * 0.4);
    bgkCity(x, w, h, h * 0.08, h * 0.25, '#6e4490', '#ffcf7a', 23, { w: 92 });
  }
  function* sfStreetArt(x) {
    x.translate(-SFB.X, -SFB.Y); const G = SFB.G, L = SFB.X, R = SFB.X + SFB.W, r = rng32(77);
    yield; // 店屋
    const kopi = (q, a, b, w) => { bgkB(q, '#8a4a32', a + 34, b - 46, w - 68, 46, 3, BGK_INK, 3); for (let i = 0; i < 6; i++) bgkL(q, '#6b3626', 2, a + 44 + i * (w - 88) / 5, b - 42, a + 44 + i * (w - 88) / 5, b - 4); bgkB(q, '#f3e3c2', a + 28, b - 54, w - 56, 10, 3, BGK_INK, 3); for (const [i, c] of [[0.24, '#f6f0e4'], [0.36, '#3aa58c'], [0.5, '#f6f0e4'], [0.64, '#e2574c']]) { bgkB(q, c, a + w * i, b - 70, 13, 16, 3, BGK_INK, 2.4); bgkE(q, '#5a2f22', a + w * i + 6.5, b - 69, 4.5, 2); } };
    const barber = (q, a, b, w) => { const cx = a + w - 40; bgkB(q, '#ffffff', cx, b - 116, 14, 62, 6, BGK_INK, 3); q.save(); q.beginPath(); q.rect(cx + 1, b - 112, 12, 54); q.clip(); for (let i = 0; i < 9; i++) bgkL(q, i % 2 ? '#e2574c' : '#3f7fd6', 5, cx - 4, b - 112 + i * 9, cx + 20, b - 122 + i * 9); q.restore(); bgkB(q, '#5a7fb8', a + 44, b - 62, 46, 40, 5, BGK_INK, 3); bgkB(q, '#5a7fb8', a + 40, b - 30, 54, 14, 5, BGK_INK, 3); bgkB(q, '#c9d2e2', a + 62, b - 16, 9, 16, 1, BGK_INK, 2.4); };
    const cloth = (q, a, b, w, gh) => { ['#e2574c', '#f2b642', '#3aa58c', '#8a5bd0', '#ff8fb0', '#3f7fd6'].forEach((c, i) => { const px = a + 30 + i * (w - 60) / 6; bgkB(q, c, px, b - gh * 0.72, (w - 60) / 6 - 5, gh * 0.62, 2, BGK_INK, 2.4); for (let k = 0; k < 4; k++) bgkE(q, bgkLt(c, 0.5), px + 9, b - gh * 0.62 + k * 17, 3); }); };
    [[-270, 290, 520, { c: '#3fa79a', sh: '#e8b04a', sign: '布庄 KAIN', sc: '#7a3f9c', front: cloth }], [18, 272, 470, { c: '#f2c36b', sh: '#2f8f7a', sign: '老街茶室 KOPITIAM', sc: '#2b7a5f', front: kopi }], [288, 244, 548, { c: '#e88a8a', sh: '#4a6fb8', sign: '理发 GUNTING', sc: '#2f5fa8', front: barber }], [530, 268, 486, { c: '#8fb6e6', sh: '#c8553f', sign: '跌打 · 凉茶', sc: '#b8322b' }], [796, 240, 540, { c: '#f0a273', sh: '#5b4a9c', sign: '杂货 RUNCIT', sc: '#a8452f' }], [1034, 260, 480, { c: '#b9d68a', sh: '#a8483f', sign: '唱片 KEDAI LAGU', sc: '#33476f' }]].forEach(([a, w, h, o], i) => bgkShop(x, a, G, w, h, { lit: 1, seed: 40 + i * 13, ...o }));
    yield; // 电线（会摇的灯笼每一格画，这里只有线）
    bgkWire(x, L, -60, 560, -110, 46); bgkWire(x, 520, -90, R, -40, 52);
    yield; // 骑楼地 + 路沿
    x.fillStyle = bgkG(x, 0, G, 0, 505, 0, '#8d6a8e', 1, '#c08a86'); x.fillRect(L, G, SFB.W, 50); for (let a = L; a < R; a += 34) { bgkL(x, 'rgba(60,35,90,.35)', 2, a, G + 2, a - 16, 498); bgkP(x, (Math.round((a - L) / 34) % 2) ? 'rgba(255,214,150,.2)' : 'rgba(90,60,130,.18)', null, 0, q => { q.moveTo(a, G + 2); q.lineTo(a + 34, G + 2); q.lineTo(a + 18, 498); q.lineTo(a - 16, 498); }); } bgkL(x, 'rgba(60,35,90,.35)', 2, L, 474, R, 474);
    x.fillStyle = 'rgba(42,27,61,.35)'; x.fillRect(L, G, SFB.W, 9);
    bgkB(x, '#d9b3a0', L - 5, 496, SFB.W + 10, 9, 0); for (let a = L, i = 0; a < R; a += 62, i++) bgkB(x, i % 2 ? '#f0e4e0' : '#4a3a62', a, 504, 62, 13, 0); bgkL(x, BGK_INK, 3.5, L, 496, R, 496); bgkL(x, BGK_INK, 3.5, L, 518, R, 518);
    yield; // 路：湿湿的，照出店的灯
    x.fillStyle = bgkG(x, 0, 518, 0, 960, 0, '#6b557f', 0.25, '#57467a', 1, '#33285c'); x.fillRect(L, 519, SFB.W, 500);
    for (let i = 0; i < 420; i++) { const a = L + r() * SFB.W, b = 524 + r() * 400, s = 1 + r() * 2.6; x.fillStyle = r() > 0.5 ? 'rgba(255,220,190,.10)' : 'rgba(30,18,60,.20)'; x.beginPath(); x.ellipse(a, b, s * 2.2, s, 0, 0, 7); x.fill(); }
    for (const [a, c] of [[-120, '#ffb0d0'], [150, '#ffd27a'], [410, '#ffb27a'], [660, '#ffd27a'], [910, '#ffc27a'], [1160, '#a8f0d0']]) { x.save(); x.translate(a, 640); x.scale(1, 1.5); bgkGlow(x, 0, 0, 100, c, 0.32); x.restore(); for (let k = 0; k < 6; k++) { x.fillStyle = bgkA(c, 0.13); x.beginPath(); x.ellipse(a + (r() - 0.5) * 90, 600 + k * 24, 34 + r() * 34, 3, 0, 0, 7); x.fill(); } }
    yield; // 打架的场：地上画的格子
    x.strokeStyle = 'rgba(255,240,214,.4)'; x.lineWidth = 5; x.beginPath(); x.ellipse(500, 564, 372, 46, 0, 0, 7); x.stroke(); bgkL(x, 'rgba(255,240,214,.32)', 4, 500, 520, 500, 608);
    for (const [a, d] of [[62, 1], [938, -1]]) { const z = a - d * 34; bgkB(x, '#ff7a3c', z - 13, 540, 26, 9, 3, BGK_INK, 3); bgkP(x, '#ff7a3c', BGK_INK, 3, q => { q.moveTo(z - 9, 541); q.lineTo(z - 3, 500); q.lineTo(z + 3, 500); q.lineTo(z + 9, 541); q.closePath(); }); bgkB(x, '#ffffff', z - 6, 516, 12, 8, 0); }
    for (let a = L + 10; a < R; a += 150) bgkB(x, 'rgba(255,214,110,.75)', a, 668, 78, 9, 3);
    bgkE(x, '#4a3b6b', 690, 720, 46, 17, BGK_INK, 3.5); for (let i = -2; i < 3; i++) bgkL(x, '#7a679c', 3.5, 690 + i * 15, 709 + Math.abs(i) * 2, 690 + i * 15, 731 - Math.abs(i) * 2);
    yield; // 骑楼下的东西：摩托、桌椅、花盆、箱子、猫
    const moto = (a, b, c) => { for (const d of [-34, 36]) { bgkE(x, '#33285c', a + d, b - 15, 16, 16, BGK_INK, 4); bgkE(x, '#cfc6e2', a + d, b - 15, 7, 7, BGK_INK, 2); } bgkP(x, c, BGK_INK, 3.5, q => { q.moveTo(a - 46, b - 32); q.quadraticCurveTo(a - 20, b - 54, a + 2, b - 34); q.lineTo(a + 16, b - 24); q.lineTo(a + 30, b - 58); q.lineTo(a + 42, b - 56); q.quadraticCurveTo(a + 50, b - 30, a + 36, b - 28); q.quadraticCurveTo(a + 20, b - 6, a - 12, b - 12); q.quadraticCurveTo(a - 40, b - 14, a - 46, b - 32); }); bgkB(x, '#33285c', a - 38, b - 54, 42, 10, 5, BGK_INK, 3); bgkL(x, BGK_INK, 4.5, a + 32, b - 56, a + 24, b - 70); bgkE(x, '#fff0b8', a + 44, b - 48, 6, 6, BGK_INK, 2.4); }; moto(330, 494, '#3aa58c'); moto(1096, 496, '#e2574c');
    const tb = (a, b) => { bgkL(x, BGK_INK, 6, a - 20, b, a + 16, b - 34); bgkL(x, BGK_INK, 6, a + 20, b, a - 16, b - 34); bgkE(x, '#f4ecdf', a, b - 37, 40, 9, BGK_INK, 3.5); bgkB(x, '#e2574c', a - 16, b - 52, 9, 14, 2, BGK_INK, 2); bgkB(x, '#ffffff', a + 4, b - 48, 14, 10, 3, BGK_INK, 2); }; bgkStool(x, 78, 492, 34, '#e2574c'); tb(128, 494); bgkStool(x, 180, 494, 34, '#3f7fd6'); bgkStool(x, 214, 490, 32, '#e2574c');
    for (const [a, c] of [[572, '#c9673f'], [606, '#3f7fd6'], [838, '#c9673f']]) { bgkP(x, c, BGK_INK, 3, q => { q.moveTo(a - 16, 466); q.lineTo(a + 16, 466); q.lineTo(a + 11, 494); q.lineTo(a - 11, 494); q.closePath(); }); bgkBush(x, a, 468, 17, a === 606 ? '#5fc27a' : '#3f9e5a', 2.6); }
    bgkCrate(x, 952, 494, 40); bgkCrate(x, 990, 494, 34, '#b8763f'); bgkCrate(x, 968, 455, 32, '#d99a55'); for (const [a, b, c] of [[958, 420, '#ff8a3c'], [970, 418, '#ff8a3c'], [978, 421, '#ffb03c']]) bgkE(x, c, a, b, 6.5, 6.5, BGK_INK, 2.2);
    bgkCat(x, 706, 492, 23, '#f0a04b'); bgkLamp(x, 262, 500, 236, 1); bgkLamp(x, 776, 500, 236, -1);
    yield; // 整个近景压一点点紫，人才会跳出来（天空那边留透明）
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = bgkG(x, 0, -100, 0, 500, 0, 'rgba(70,40,130,.26)', 0.7, 'rgba(70,35,110,.08)', 1, 'rgba(70,35,110,0)'); x.fillRect(L, SFB.Y, SFB.W, 1210); x.globalCompositeOperation = 'source-over';
  }
  // 整条街合成一张（一格画一点，画好之前先用渐层）
  const sfB = { k: '', c: null, g: null };
  function* sfBgG(s) {
    const X0 = SFB.X, Y0 = -640, W = SFB.W, H = 1600, c = bgkCv(W * s, H * s), x = c.getContext('2d', { alpha: false }); x.scale(s, s); x.lineJoin = x.lineCap = 'round'; x.translate(-X0, -Y0); x.fillStyle = '#33285c'; x.fillRect(X0, Y0, W, H); const fk = 1.5; x.save(); x.translate(X0 + (W - 1100 * fk) / 2, SFB.G - 60 - 700 * fk); x.scale(fk, fk); sfFarArt(x, 1100, 700); x.restore(); yield;
    const near = bgkCv(SFB.W * s, SFB.H * s), y = near.getContext('2d'); y.scale(s, s); y.lineJoin = y.lineCap = 'round'; yield* sfStreetArt(y); yield; x.drawImage(near, SFB.X, SFB.Y, SFB.W, SFB.H); near.width = near.height = 1; yield;
    for (const [x0, y0, x1, y1, sag, n] of [[SFB.X, -60, 560, -110, 46, 6], [520, -90, SFB.X + SFB.W, -40, 52, 5]]) for (let i = 0; i < n; i++) { const p = bgkOnWire(x0, y0, x1, y1, sag, (i + 0.6) / n); x.save(); x.translate(p[0], p[1]); x.rotate(Math.sin(i * 1.3 + x0) * 0.1); bgkLant(x, 0, 34, 19, i % 2 ? '#ff5a4a' : '#ff9a3c'); x.restore(); }
    for (const d of [-1, 1]) for (let j = 0; j < 3; j++) bgkCrate(x, 500 + d * (388 + (j === 2 ? 5 : 0)), 562 - j * 50, 52, j % 2 ? '#b8763f' : '#d99a55'); return c;
  }
  // ── 平面画面（3D 还没好、或手机跑不动）──
  function sf2Draw(G, q, dt, now) {
    const w = sf, el = w.canvas, dpr = Math.min(1.5, window.devicePixelRatio || 1), W = q.W, H = q.H, s = w.L.N.s, m = q.m, X = q.X, Y = q.Y; if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); } w.c2 = 1; const x = el.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bs = Math.round(clamp(H / 1000 * dpr, 0.55, 1.05) * 20) / 20, bk = 'k' + bs; if (sfB.k !== bk) { sfB.k = bk; sfB.g = sfBgG(bs); } if (sfB.g) { const t0 = performance.now(); let r; do r = sfB.g.next(); while (!r.done && performance.now() - t0 < 6); if (r.done) { sfB.c = r.value; sfB.s = bs; sfB.g = null; } }
    x.fillStyle = '#33285c'; x.fillRect(0, 0, W, H); if (sfB.c) { const k = m / 75; x.drawImage(sfB.c, X((SFB.X - 500) / 75), Y((560 + 640) / 75), SFB.W * k, 1600 * k); } else { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a2a86'); g.addColorStop(0.45, '#e0688f'); g.addColorStop(0.62, '#ffb27a'); g.addColorStop(0.63, '#6b557f'); g.addColorStop(1, '#33285c'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    const hot = now < w.hot || G.ph !== 'fight', t = now / 1000; sfCrowd(G).forEach((c, i) => { const px = X(c.x * 0.95), h = 1.42 * m; if (px > -h && px < W + h) chx2Q(x, c.id, px, Y(0.72 + (i % 2) * 0.08), h, { anim: hot ? 'cheer' : ['idle', 'cheer', 'idle', 'wave'][i % 4], t: t + i * 0.37, view: 'front', dir: c.x > 0 ? -1 : 1 }); });
    for (const i of [0, 1]) { const v = w.v[i], p = v.p; if (!p || v.hide) continue; bgkE(x, `rgba(28,18,56,${0.42 - Math.min(0.3, v.y * 0.09)})`, X(v.x), Y(0) + 2, 0.55 * m * v.b / (1 + v.y * 0.2), 0.14 * m * v.b / (1 + v.y * 0.2)); if (p.mt >= 100 && s.ov < 0) { x.strokeStyle = `rgba(255,212,90,${0.6 + 0.3 * Math.sin(now * 0.012)})`; x.lineWidth = 0.07 * m; x.beginPath(); x.ellipse(X(v.x), Y(0), 0.75 * m, 0.2 * m, 0, 0, 7); x.stroke(); } }
    [0, 1].sort((a, b) => sfAtk(s.p[a]) - sfAtk(s.p[b])).forEach(i => { const v = w.v[i], p = v.p; if (!p || v.hide) return; const h = SF.H * m, id = G.pair[i], cx = X(v.x), cy = Y(v.y + SF.H / 2 * v.sy * v.b); if ((v.st === 'dive' || v.st === 'dash' || v.st === 'sup') && Math.hypot(p.vx, p.vy) > 9) { x.save(); x.translate(cx, cy); x.rotate(-Math.atan2(p.vy, p.vx)); for (const [d, l] of [[-0.32, 1.2], [-0.12, 1.8], [0.1, 1.5], [0.32, 1]]) { const g = x.createLinearGradient(-h * l, 0, 0, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.8)'); x.fillStyle = g; x.fillRect(-h * l, d * h - 2, h * l, Math.max(3, 0.05 * m)); } x.restore(); }
      x.save(); x.translate(cx, cy); x.rotate(-v.rot); x.scale(v.sx * v.b, v.sy * v.b); chx2Q(x, id, 0, h / 2, h, { anim: v.an, t: v.t, dir: v.f, even: true, shadow: false }, 'idle'); x.restore(); if (v.st === 'stun') bgkStars(x, cx, Y(v.y + 2.05), 0.45 * m, t); });
    for (const z of s.pr) { x.save(); x.translate(X(z.x), Y(z.y)); if (z.k === 'wave') { const c = sf2Draw.wv || (sf2Draw.wv = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 200; sfWaveArt(c.getContext('2d'), 256, 200); return c; })()); x.scale(z.d, 1); x.drawImage(c, -0.75 * m, -1.25 * m, 1.5 * m, 1.25 * m); } else if (z.k === 'twist') { x.lineCap = 'round'; for (let k = 0; k < 7; k++) { const R = (0.2 + k * 0.11) * m, o = Math.sin(now * 0.02 + k) * 0.08 * m; x.strokeStyle = k % 2 ? 'rgba(230,251,255,.95)' : 'rgba(150,226,250,.9)'; x.lineWidth = 0.1 * m; x.beginPath(); x.ellipse(o, -(0.2 + k * 0.45) * m, R, R * 0.28, 0, now * 0.02 + k, now * 0.02 + k + 4.8); x.stroke(); } } else { x.translate(0, -0.35 * m); x.rotate(z.t * 0.2); const k = 0.5 * m; bgkE(x, z.b ? '#ff6f91' : '#3f9be0', 0, 0, k, k * 0.42, BGK_INK, 3); bgkP(x, null, '#fff4dc', k * 0.18, c => { c.moveTo(-k * 0.05, -k * 0.34); c.lineTo(k * 0.45, 0); c.lineTo(-k * 0.05, k * 0.34); }); } x.restore(); if (z.k === 'slip') { x.strokeStyle = 'rgba(255,74,74,.85)'; x.lineWidth = 3; x.beginPath(); x.ellipse(X(z.x), Y(0), 0.45 * m, 0.13 * m, 0, 0, 7); x.stroke(); } }
    for (const i of [0, 1]) if (s.p[i].st === 'sup' && s.p[i].sf === 9) { x.strokeStyle = 'rgba(255,74,74,.9)'; x.lineWidth = 4; x.beginPath(); x.ellipse(X(s.p[i].x), Y(0), 0.9 * m, 0.24 * m, 0, 0, 7); x.stroke(); }
    for (const e of w.fx) { e.t += w.pz ? dt * 0.12 : dt; const a = X(e.x), b = Y(e.y); if (e.k === 'dust') bgkPuff(x, a, b, 0.5 * m, Math.min(1, e.t * 2.6), '#e9d3dc'); else if (e.k === 'ring' || e.k === 'slam') { const u = e.t * 3; if (u < 1) { x.strokeStyle = `rgba(255,236,190,${1 - u})`; x.lineWidth = 0.1 * m; x.beginPath(); x.ellipse(a, b, (e.k === 'slam' ? 3.2 : 1) * u * m, (e.k === 'slam' ? 0.8 : 0.3) * u * m, 0, 0, 7); x.stroke(); } } else bgkHit(x, a, b, 0.95 * m * (e.n || 1), Math.min(1, e.t * 3), e.k === 'wall' ? '#ff8a4a' : '#ffd43b', e.x * 9); } w.fx = w.fx.filter(e => e.t < 0.45);
  }

  // ── 血条、字、手势提示 ──
  function sfSay(t, cls = '', ms = 1100) { const h = `<b class="${cls}">${t}</b>`; if (sf) sf.wd = { h, ms, t0: performance.now() }; sfWord(h, ms, 0); }
  function sfWord(h, ms, past) { const e = $('#sfWd'); if (!e) return; e.innerHTML = past < ms ? h : ''; if (e.firstChild) { e.firstChild.style.animationDuration = ms + 'ms'; e.firstChild.style.animationDelay = -past + 'ms'; } } // 画面重画（回合结束会存一次）时，字接着放，不会断
  function sfCombo(i, n) { const e = $('#sfCb' + i); if (!e) return; e.innerHTML = `<b><i>${n}</i> 连打</b>`; }
  function sfCine(G, i) { const e = $('#sfSp'); if (!e) return; const id = G.pair[i], c = SF_CH[sf.C.ch[i]]; e.className = 'sf-sp ' + (i ? 'r' : 'l'); e.style.setProperty('--c', c.c); e.innerHTML = `<i class="bg"></i><i class="ln"></i><img alt=""><div><small>${esc(pname(id))}</small><b>${c.sn}</b></div>`; const im = e.querySelector('img'); chxImgSoon(id, 260, 'angry', u => { if (im) im.src = u; }); e.classList.add('on'); clearTimeout(sfCine.t); sfCine.t = setTimeout(() => { e.classList.remove('on'); }, 820); }
  const SF_HT = [['u', '往上滑', '跳'], ['d', '空中往下滑', '踩他'], ['f', '往前滑', '撞他'], ['b', '往后滑', '闪开']];
  function sfHintDone(a, i, p, s) { const w = sf, o = s.p[1 - i], to = o.x >= p.x ? 'r' : 'l', k = a === 'u' ? 'u' : a === 'p' ? 'p' : p.y > 0.05 && (a === 'd' || a === to) ? 'd' : a === to ? 'f' : a === 'd' ? '' : 'b'; if (!k || w.hint[k]) return; w.hint[k] = 1; store.set('pg.sfHint', w.hint); w.hudK.ht = ''; const e = document.querySelector(`.sf-ht [data-h="${k}"]`); if (e) e.classList.add('ok'); }
  function sfThrow(id, e) { // 旁边的人丢东西：只是好笑，不扣血
    const box = $('#sfTh'), w = sf; if (!box || !w || box.childElementCount > 8) return; const d = document.createElement('i'), W = box.clientWidth, H = box.clientHeight, x1 = W * (0.2 + Math.random() * 0.6), y1 = H * (0.34 + Math.random() * 0.3), x0 = Math.random() * W; d.textContent = ['🍅', '🥚', '🎈', '👏'][e] || '🍅'; box.appendChild(d); sfx.gThrow(0.5);
    const an = d.animate([{ transform: `translate(${x0}px,${H + 20}px) scale(1.5) rotate(0)` }, { transform: `translate(${(x0 + x1) / 2}px,${y1 - 90}px) scale(1.1) rotate(300deg)`, offset: 0.6 }, { transform: `translate(${x1}px,${y1}px) scale(.8) rotate(560deg)`, offset: 0.94 }, { transform: `translate(${x1}px,${y1}px) scale(1.7) rotate(560deg)`, opacity: 0 }], { duration: 620, easing: 'ease-out', fill: 'both' }); an.onfinish = () => { d.remove(); sfx.pop(); };
  }
  function sfHud(G, q, now, dt) {
    const w = sf, s = w.L.N.s, K = w.hudK, box = $('#sfHud'); if (!box) return; if (K.el !== box) { w.hudK = { el: box }; return sfHud(G, q, now, dt); } const set = (k, v, f) => { if (K[k] !== v) { K[k] = v; f(v); } }, mx = sfMax(w.C), mine = G.pair.indexOf(me.id);
    for (const i of [0, 1]) { const p = s.p[i], v = w.v[i], h = Math.max(0, p.hp / mx), full = p.mt >= 100; v.hp += (h - v.hp) * (h > v.hp ? 1 : now - w.cbT[1 - i] > 420 ? Math.min(1, dt * 7) : 0);
      set('h' + i, Math.round(h * 200), a => { $(`#sfH${i}`).style.transform = `scaleX(${a / 200})`; }); set('w' + i, Math.round(v.hp * 200), a => { $(`#sfW${i}`).style.transform = `scaleX(${a / 200})`; }); set('m' + i, Math.round(p.mt), a => { $(`#sfM${i}`).style.transform = `scaleX(${a / 100})`; }); set('c' + i, (h < 0.25 ? 'low ' : '') + (full ? 'full ' : '') + (p.st === 'hurt' || p.st === 'ko' ? 'hit' : ''), a => { $(`#sfP${i}`).className = `sf-p ${i ? 'r' : 'l'} ${a}`; });
      const md = p.st === 'ko' ? 'ko' : p.st === 'hurt' || p.st === 'stun' ? 'hurt' : h < 0.25 ? 'scared' : full ? 'angry' : 'ok'; set('f' + i, md, a => { const im = $(`#sfF${i}`); chxImgSoon(G.pair[i], 110, a, u => { if (im && K['f' + i] === a) im.src = u; }); }); }
    const left = clamp(Math.ceil((SF.INTRO + SF.TIME * 60 - s.k) / 60), 0, SF.TIME); set('t', left + (left <= 10 ? 'x' : ''), () => { const e = $('#sfTm'); e.firstChild.textContent = left; e.classList.toggle('hot', left <= 10); if (left <= 5 && left > 0 && s.ov < 0 && G.ph === 'fight') sfx.tick(); });
    if (G.ph === 'fight' && s.ov < 0 && !w.hold) { if (s.k < SF.INTRO) set('rd', s.k > 12 ? 1 : 0, a => { if (a) { const last = Math.max(...G.pair.map(id => G.wins[id] || 0)) === (G.need || 3) - 1 && G.pair.every(id => (G.wins[id] || 0) === (G.need || 3) - 1); sfSay(last ? '决胜回合' : `第 ${G.round} 回合`, 'rd', 1150); sfx.drum(); } }); else set('go', 1, () => { if (s.k < SF.INTRO + 60) { sfSay('开打！', 'go', 700); sfx.go(); } }); }
    // 名字、「你」跟着人
    for (const i of [0, 1]) { const e = $('#sfN' + i), v = w.v[i]; if (e) { const y = q.Y(v.y + (v.st === 'ko' ? 1 : 2.25) * v.b), x = q.X(v.x); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const o = s.k < SF.INTRO + 90 || i === mine ? 1 : 0; set('no' + i, v.hide || v.st === 'stun' ? 0 : o, a => { e.style.opacity = a; }); } if (w.cb[i] && now - w.cbT[i] > 1500) { w.cb[i] = 0; const c = $('#sfCb' + i); if (c) c.innerHTML = ''; } }
    // 下面：第一次教手势；大招好了；要狂点；等人
    const p = mine >= 0 ? s.p[mine] : null, ai = p && sfAi(G, me.id), wait = G.ph === 'fight' && s.ov < 0 && (w.hold ? '接回去…' : w.L.wait > 900 && !(w.L.own[0] && w.L.own[1]) ? `等 ${pname(G.pair[w.L.own[0] ? 1 : 0])} 回来…` : ''); set('wt', wait || '', a => { const e = $('#sfWt'); e.textContent = a; e.classList.toggle('on', !!a); });
    if (G.ph === 'between' && now - w.end > 1250) set('bw', 1, () => { const wi = G.roundWin[G.round], j = G.pair.indexOf(wi); if (j >= 0) sfSay(s.ov === j && s.p[j].hp >= mx ? `${esc(pname(wi))} 完美！` : `${esc(pname(wi))} 赢了`, 'win', 1500); }); const play = p && !ai && G.ph === 'fight' && s.ov < 0 && !wait, st = !play ? (ai && G.ph === 'fight' ? 'ai' : '') : p.st === 'stun' ? 'stun' : p.mt >= 100 ? 'sup' : 'ht'; const fd = p ? (p.f > 0 ? 'r' : 'l') : ''; set('ht', st + (st === 'ht' ? fd + JSON.stringify(w.hint) : ''), () => { const e = $('#sfHt'); if (st === 'ht') { const L = SF_HT.filter(h => !w.hint[h[0]]); e.className = 'sf-ht'; e.innerHTML = L.map(([k, a, b]) => { const d = k === 'u' ? 'u' : k === 'd' ? (fd === 'r' ? 'dr' : 'dl') : (k === 'f') === (fd === 'r') ? 'r' : 'l'; return `<div data-h="${k}"><span class="ar ${d}"><i></i></span><b>${b}</b><small>${a}</small></div>`; }).join(''); } else { e.className = 'sf-ht ' + st; e.innerHTML = st === 'stun' ? '<p class="mash">狂点！</p>' : st === 'sup' ? `<p class="sup"><i>连点两下</i>${SF_CH[w.C.ch[mine]].sn}</p>` : st === 'ai' ? '<p>电脑先帮你打，下一回合还你</p>' : ''; } });
  }
  function sfBind(w) { // 手指：滑一点点就出招，不用等放手；同一根手指可以一直滑
    const pad = $('#sfPad'); if (!pad) return; const F = w.fg || (w.fg = {}); w.tap = w.tap || -1e9;
    pad.onpointerdown = e => { e.preventDefault(); const now = performance.now(); F[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, lt: e.timeStamp, fr: w.fr || 0, t: now, d: '', n: 0 }; const G = sfGet(), i = G ? G.pair.indexOf(me.id) : -1; if (i >= 0 && w.L && w.L.N.s.p[i].st === 'stun') { F[e.pointerId].n = 1; sfIn('m'); } };
  }
  function sfSwipe(f, x, y, now) { // 一直往同一边滑 = 一下；停一下再滑、换方向 = 新的一下
    if (Math.abs(x - f.lx) + Math.abs(y - f.ly) > 3) { const fr = (sf && sf.fr) || 0; if (now - f.lt > 110 && fr - f.fr > 3) { f.d = ''; f.x = f.lx; f.y = f.ly; } f.lx = x; f.ly = y; f.lt = now; f.fr = fr; } // 要真的停住（画面有照样画了几格）才算停；手机卡一下不算，不然滑一次会变两招
    if ((f.d === 'u' && y < f.y) || (f.d === 'd' && y > f.y) || (f.d === 'l' && x < f.x) || (f.d === 'r' && x > f.x)) { f.x = x; f.y = y; } // 从最远的那一点开始算，回头马上就有反应
    const dx = x - f.x, dy = y - f.y, ax = Math.abs(dx), ay = Math.abs(dy); if (Math.max(ax, ay) < 20) return; const d = ax > ay * 1.15 ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'; f.x = x; f.y = y; if (d === f.d) return; f.d = d; f.n++; sfIn(d);
  }
  function sfMove(e) { const f = sf && sf.fg && sf.fg[e.pointerId]; if (!f) return; const L = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (L.length > 1) for (const q of L) sfSwipe(f, q.clientX, q.clientY, q.timeStamp || e.timeStamp); else sfSwipe(f, e.clientX, e.clientY, e.timeStamp); } // 听整个画面的：画面重画、手指滑出去也不会断
  function sfUp(e) { const w = sf, f = w && w.fg && w.fg[e.pointerId]; if (!f) return; delete w.fg[e.pointerId]; const now = performance.now(); if (e.type === 'pointercancel' || f.n || now - f.t > 260 || Math.hypot(e.clientX - f.x0, e.clientY - f.y0) > 14) return; if (now - w.tap < 330) { w.tap = -1e9; sfIn('p'); } else w.tap = now; }

  { const css = `.cv canvas.sf3d{z-index:0}.cv canvas.sf2d{z-index:1;pointer-events:none}
#sfcv{background:#33285c;overflow:hidden}.sf-pad{position:absolute;inset:0;z-index:3;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.sf-hud{position:absolute;inset:0;z-index:5;pointer-events:none;overflow:hidden;font-variant-numeric:tabular-nums;font-family:var(--fd)}
.sf-top{position:absolute;left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));top:8px;display:flex;align-items:flex-start;gap:7px}
.sf-p{flex:1;min-width:0;display:grid;grid-template-columns:46px 1fr;column-gap:6px;align-items:start}.sf-p.r{direction:rtl}.sf-p>img{grid-row:1/4;width:46px;height:46px;border-radius:14px;object-fit:cover;background:linear-gradient(160deg,color-mix(in srgb,var(--c) 85%,#fff),color-mix(in srgb,var(--c) 60%,#1b1440));border:2px solid #fff;box-shadow:0 3px 0 #2a1b3d,0 5px 12px rgba(20,8,50,.45)}.sf-p.r>img{transform:scaleX(-1)}
.sf-p.hit>img{animation:sfHit .22s}.sf-p.full>img{border-color:#ffd43b;box-shadow:0 0 0 2px #ff8a3c,0 0 16px #ffc93b}
.sf-nm{display:flex;align-items:center;gap:5px;height:16px;font:900 12px/16px var(--fd);color:#fff;text-shadow:0 1px 0 #2a1b3d,0 0 5px rgba(30,10,60,.8)}.sf-nm b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:900}.sf-nm i{flex:none;width:11px;height:11px;border-radius:50%;background:#251a3f;border:2px solid #fff;box-sizing:border-box}.sf-nm i.on{background:radial-gradient(circle at 35% 30%,#fff8cf,#ffc22e 60%);box-shadow:0 0 8px #ffce3b}
.sf-hp{position:relative;height:17px;margin-top:2px;border-radius:5px 5px 5px 5px;background:#2a1b3d;border:2px solid #fff;overflow:hidden;box-shadow:0 2px 0 #2a1b3d}.sf-p.l .sf-hp{transform:skewX(-14deg)}.sf-p.r .sf-hp{transform:skewX(14deg)}.sf-hp i{position:absolute;inset:0;transform-origin:right}.sf-p.r .sf-hp i{transform-origin:left}.sf-hp i:first-child{background:#fff}.sf-hp i:last-child{background:linear-gradient(180deg,#ffe98a 0,#ffb52e 45%,#ff7b2e 55%,#ff9a3c)}.sf-p.low .sf-hp i:last-child{background:linear-gradient(180deg,#ff9aa6,#ff3b4e 50%,#d9163a);animation:sfLow .4s infinite alternate}
.sf-mt{position:relative;height:8px;width:78%;margin-top:3px;border-radius:4px;background:#251a3f;overflow:hidden;box-shadow:0 0 0 1.5px rgba(255,255,255,.75)}.sf-p.l .sf-mt{margin-left:auto;transform:skewX(-14deg)}.sf-p.r .sf-mt{margin-right:auto;transform:skewX(14deg)}.sf-mt i{position:absolute;inset:0;transform-origin:right;background:linear-gradient(180deg,#aef3ff,#36b6ff)}.sf-p.r .sf-mt i{transform-origin:left}.sf-p.full .sf-mt i{background:linear-gradient(90deg,#ffd43b,#fff7c9,#ff8a3c,#ffd43b);background-size:200% 100%;animation:sfFull .7s linear infinite}
.sf-tm{flex:none;width:52px;text-align:center;font:900 32px/38px var(--fd);color:#fff;-webkit-text-stroke:6px #2a1b3d;paint-order:stroke fill;padding-top:2px}.sf-tm.hot{color:#ff5a5a;animation:sfLow .5s infinite alternate}.sf-tm small{display:block;font:900 10px/13px var(--fd);-webkit-text-stroke:3px #2a1b3d;paint-order:stroke fill;color:#ffe9a8;white-space:nowrap}
.sf-mod{position:absolute;left:50%;top:70px;transform:translateX(-50%);padding:3px 11px;border-radius:99px;background:rgba(42,27,61,.78);color:#ffe066;font:900 12px/18px var(--fd);white-space:nowrap;border:1.5px solid rgba(255,224,102,.6)}
.sf-wd{position:absolute;left:0;right:0;top:29%;text-align:center}.sf-wd b{display:inline-block;font:900 italic min(17vw,92px)/1 var(--fd);color:#ffe45c;-webkit-text-stroke:14px #2a1b3d;paint-order:stroke fill;animation:sfWd 1s both;letter-spacing:-.02em;filter:drop-shadow(0 5px 0 rgba(42,27,61,.7));white-space:nowrap}.sf-wd b.rd{color:#fff;font-size:min(13vw,72px)}.sf-wd b.go{color:#ff6b3c;font-size:min(20vw,110px)}.sf-wd b.ko{color:#ff4b3c;font-size:min(25vw,150px)}.sf-wd b.win{color:#ffe45c;font-size:min(11vw,64px);-webkit-text-stroke-width:11px}.sf-wd b.sm{color:#fff;font-size:min(8.4vw,40px);-webkit-text-stroke-width:9px}.sf-wd b.bad{color:#ff7b7b;font-size:min(11vw,56px);-webkit-text-stroke-width:10px}
.sf-cb{position:absolute;top:104px;font:900 italic 21px/1 var(--fd);color:#fff;-webkit-text-stroke:6px #2a1b3d;paint-order:stroke fill}.sf-cb.l{left:14px}.sf-cb.r{right:14px}.sf-cb b{display:inline-block;animation:sfCb .22s both}.sf-cb i{font-size:42px;color:#ffd43b}
.sf-nt{position:absolute;left:0;top:0;transition:opacity .25s}.sf-nt span{position:absolute;transform:translate(-50%,-100%);padding:1px 9px;border-radius:99px;background:var(--c);color:#fff;font:900 12px/18px var(--fd);white-space:nowrap;border:2px solid #fff;box-shadow:0 2px 0 #2a1b3d;text-shadow:0 1px 2px rgba(0,0,0,.45)}.sf-nt span:after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-5px;border:5px solid transparent;border-top-color:#fff;border-bottom:0}
.sf-wt{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);padding:8px 16px;border-radius:14px;background:rgba(27,20,64,.86);color:#fff;font:800 14px/20px var(--fd);opacity:0;transition:opacity .2s}.sf-wt.on{opacity:1}
.sf-ht{position:absolute;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:8px;padding:0 10px}.sf-ht>div{flex:1;max-width:104px;padding:8px 4px 7px;border-radius:16px;background:rgba(35,24,70,.74);border:1.5px solid rgba(255,255,255,.28);text-align:center;color:#fff}.sf-ht>div b{display:block;font:900 14px/18px var(--fd)}.sf-ht>div small{display:block;font:700 10.5px/14px var(--fd);color:#cfc6ef;white-space:nowrap}.sf-ht>div.ok{background:#2f9e44;border-color:#b2f2bb;transform:scale(1.08);transition:.15s}
.sf-ht .ar{display:block;width:44px;height:44px;margin:0 auto 3px;position:relative}.sf-ht .ar:before{content:'';position:absolute;inset:0;background:linear-gradient(0deg,rgba(255,212,59,0) 8%,#ffd43b 62%);clip-path:polygon(50% 0,92% 44%,66% 44%,66% 100%,34% 100%,34% 44%,8% 44%)}.sf-ht .ar i{position:absolute;left:50%;top:50%;width:17px;height:17px;margin:-8px;border-radius:50%;background:#fff;border:3px solid #2a1b3d;box-sizing:border-box;box-shadow:0 0 0 5px rgba(255,255,255,.28);animation:sfSw 1.15s cubic-bezier(.3,0,.2,1) infinite}.sf-ht .ar.r{transform:rotate(90deg)}.sf-ht .ar.l{transform:rotate(-90deg)}.sf-ht .ar.dr{transform:rotate(135deg)}.sf-ht .ar.dl{transform:rotate(-135deg)}
.sf-ht p{margin:0;padding:9px 20px;border-radius:99px;background:rgba(35,24,70,.8);color:#fff;font:900 15px/22px var(--fd);border:2px solid rgba(255,255,255,.4)}.sf-ht p.sup{background:linear-gradient(180deg,#ffdf5c,#ff9a2e);color:#3a1a10;border-color:#fff;font-size:18px;animation:sfPu .5s infinite alternate}.sf-ht p.sup i{font-style:normal;font-size:13px;margin-right:8px;padding:2px 8px;border-radius:99px;background:rgba(58,26,16,.2)}.sf-ht p.mash{background:#ff3b4e;font-size:28px;line-height:36px;padding:8px 34px;animation:sfPu .11s infinite alternate}
.sf-sp{position:absolute;inset:0;opacity:0;visibility:hidden;overflow:hidden}.sf-sp.on{opacity:1;visibility:visible}.sf-sp:before{content:'';position:absolute;inset:0;background:rgba(20,8,48,.5)}.sf-sp .bg{position:absolute;left:-15%;right:-15%;top:calc(50% - min(22%,150px));height:min(44%,300px);background:linear-gradient(90deg,color-mix(in srgb,var(--c) 55%,#1b1040),var(--c) 45%,color-mix(in srgb,var(--c) 60%,#fff));border-top:6px solid #fff;border-bottom:6px solid #fff;transform:rotate(-7deg);animation:sfSpB .8s both}.sf-sp .ln{position:absolute;left:-15%;right:-15%;top:30%;bottom:28%;transform:rotate(-7deg);background:repeating-linear-gradient(0deg,rgba(255,255,255,.34) 0 2px,transparent 2px 23px,rgba(255,255,255,.2) 23px 27px,transparent 27px 41px);animation:sfSpL .16s linear infinite}.sf-sp img{position:absolute;top:50%;height:min(54%,380px);transform:translateY(-54%);-webkit-mask-image:linear-gradient(#000 80%,transparent 97%);mask-image:linear-gradient(#000 80%,transparent 97%);filter:drop-shadow(0 8px 0 rgba(42,27,61,.55));animation:sfSpI .8s both}.sf-sp.l img{left:-3%}.sf-sp.r img{right:-3%;scale:-1 1}.sf-sp div{position:absolute;top:59%;text-align:right;transform:rotate(-7deg)}.sf-sp.l div{right:6%}.sf-sp.r div{left:6%;text-align:left}.sf-sp div small{display:block;font:900 15px/20px var(--fd);color:#fff;-webkit-text-stroke:4px #2a1b3d;paint-order:stroke fill}.sf-sp div b{display:block;font:900 italic min(13vw,84px)/1.05 var(--fd);color:#fff;-webkit-text-stroke:12px #2a1b3d;paint-order:stroke fill;animation:sfWd .8s both;white-space:nowrap}
.sf-th{position:absolute;inset:0}.sf-th i{position:absolute;left:0;top:0;font:36px/1 sans-serif;margin:-18px;will-change:transform}.sf-see{position:absolute;left:0;right:0;bottom:calc(12px + env(safe-area-inset-bottom));z-index:6;display:flex;justify-content:center;align-items:center;gap:9px;pointer-events:none}.sf-see button{pointer-events:auto;width:54px;height:54px;border-radius:18px;border:2px solid rgba(255,255,255,.5);background:rgba(35,24,70,.8);font-size:26px;padding:0;touch-action:manipulation}.sf-see button:active{transform:scale(.88)}.sf-see span{color:#fff;font:800 12px/16px var(--fd);text-shadow:0 1px 3px #000}
#sfcv .endcard.late{animation:sfLate .35s 2.3s both}
.sf-pick{display:flex;flex-direction:column;gap:10px;max-width:440px;margin:0 auto;padding:4px 2px 14px;width:100%}.sf-vs{position:relative;display:flex;border-radius:22px;overflow:hidden;border:3px solid #2a1b3d;box-shadow:0 6px 0 rgba(20,10,50,.35);height:clamp(150px,25vh,250px);background:#2a1b3d}.sf-vs>div{flex:1;position:relative;min-width:0;background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--c) 70%,#fff4d8),color-mix(in srgb,var(--c) 70%,#33205f) 78%)}.sf-vs>div:first-child{clip-path:polygon(0 0,108% 0,92% 100%,0 100%);margin-right:-5px}.sf-vs>div:nth-child(2){clip-path:polygon(8% 0,100% 0,100% 100%,-8% 100%);margin-left:-5px}.sf-vs img{position:absolute;left:0;right:0;bottom:30px;margin:auto;height:calc(100% - 40px);max-width:100%;object-fit:contain}.sf-vs>div:nth-child(2) img{transform:scaleX(-1)}.sf-vs b{position:absolute;left:0;right:0;bottom:0;padding:4px 12px 5px;background:rgba(30,16,60,.72);color:#fff;font:900 14px/17px var(--fd);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf-vs b small{display:block;font:800 11px/13px var(--fd);color:#ffe066}.sf-vs>i{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);font:900 italic 46px/1 var(--fd);color:#ffe45c;-webkit-text-stroke:10px #2a1b3d;paint-order:stroke fill;z-index:2}.sf-vs em{position:absolute;top:7px;left:9px;font:900 11px/18px var(--fd);padding:0 8px;border-radius:99px;background:#2f9e44;color:#fff;z-index:2}.sf-vs>div:nth-child(2) em{left:auto;right:9px}
.sf-bar{height:7px;border-radius:9px;background:rgba(120,130,190,.28);overflow:hidden}.sf-bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#ff8a3c,#ffd43b);transform-origin:left;animation:sfBar 10s linear both}.sf-rule{display:flex;align-items:center;gap:9px;padding:8px 13px;border-radius:15px;background:linear-gradient(90deg,#5b2a9e,#8a3bc2);color:#fff;font:700 13px/18px var(--fd)}.sf-rule b{font-weight:900;color:#ffe066;font-size:15px;white-space:nowrap}
.sf-ch{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.sf-c{position:relative;border:3px solid #2a1b3d;border-radius:18px;overflow:hidden;padding:0 0 8px;color:#fff;text-align:center;font:inherit;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 78%,#fff),color-mix(in srgb,var(--c) 58%,#2b1a55) 62%);touch-action:manipulation}.sf-c canvas{display:block;width:100%;height:clamp(84px,15.5vh,150px);pointer-events:none}.sf-c span{display:block;font:900 14px/18px var(--fd);text-shadow:0 1px 2px #2a1b3d}.sf-c small{display:block;font:700 10.5px/14px var(--fd);opacity:.95;padding:0 4px;min-height:28px}.sf-c.on{border-color:#ffe066;box-shadow:0 0 0 3px #ff8a3c,0 0 18px rgba(255,200,60,.6)}.sf-c.on:after{content:'✓';position:absolute;right:6px;top:6px;width:22px;height:22px;border-radius:50%;background:#ffe066;color:#2a1b3d;font:900 15px/22px var(--fd)}.sf-c:active{transform:scale(.96)}
.sf-bet{display:flex;gap:9px}.sf-bet button{flex:1;border:3px solid #2a1b3d;border-radius:16px;padding:11px 6px;color:#fff;font:900 15px/20px var(--fd);background:var(--c);text-shadow:0 1px 2px rgba(0,0,0,.4)}.sf-bet button.on{outline:4px solid #ffe066}
@media (orientation:landscape) and (max-height:560px){.sf-top{left:max(60px,env(safe-area-inset-left));right:max(60px,env(safe-area-inset-right))}.sf-mod{top:58px}.sf-wd{top:24%}.sf-wd b.ko{font-size:min(34vh,150px)}.sf-cb{top:88px}.sf-ht{justify-content:flex-start;left:max(10px,env(safe-area-inset-left));bottom:8px}.sf-ht:is(.sup,.stun,.ai){justify-content:center}.sf-sp div{top:50%}.sf-ht>div{max-width:84px;padding:4px 4px}.sf-ht .ar{width:30px;height:30px}.sf-pick{max-width:760px;display:grid;grid-template-columns:300px 1fr;align-items:start}.sf-pick>.sf-l{display:flex;flex-direction:column;gap:10px}.sf-c canvas{height:74px}.sf-vs{height:150px}}
.sf-l,.sf-r{display:flex;flex-direction:column;gap:10px}
@keyframes sfWd{0%{transform:scale(2.6) rotate(-9deg);opacity:0}13%{transform:scale(.94) rotate(-4deg);opacity:1}20%{transform:scale(1.04) rotate(-4deg)}84%{transform:scale(1) rotate(-4deg);opacity:1}100%{transform:scale(1.25) rotate(-4deg);opacity:0}}@keyframes sfCb{0%{transform:scale(1.9) rotate(-12deg)}100%{transform:none}}@keyframes sfHit{0%,60%{filter:brightness(2.4) saturate(0)}30%{translate:-5px 3px}70%{translate:4px -2px}}@keyframes sfLow{to{filter:brightness(1.5)}}@keyframes sfFull{to{background-position:-200% 0}}@keyframes sfPu{to{transform:scale(1.07)}}@keyframes sfSw{0%{transform:translateY(17px);opacity:0}18%{opacity:1}70%{transform:translateY(-17px);opacity:1}100%{transform:translateY(-19px);opacity:0}}@keyframes sfSpB{0%{transform:rotate(-7deg) scaleY(0)}14%,82%{transform:rotate(-7deg) scaleY(1)}100%{transform:rotate(-7deg) scaleY(0)}}@keyframes sfSpL{to{background-position:0 41px}}@keyframes sfSpI{0%{translate:-70% 0;opacity:0}18%{translate:4% 0;opacity:1}85%{translate:7% 0;opacity:1}100%{translate:30% 0;opacity:0}}@keyframes sfLate{from{opacity:0;visibility:hidden}to{opacity:1;visibility:visible}}@keyframes sfBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}`; const e = document.createElement('style'); e.textContent = css; document.head.appendChild(e); }

  function sfPickLoop() { // 选派别那页：每张卡用你自己的人示范那一派的跳和踩
    const L = $$('.sf-c canvas'), G = sfGet(); if (!L.length || !G || G.ph !== 'pick') return; const now = performance.now(); if (now - (sfPickLoop.t || 0) < 48) { requestAnimationFrame(sfPickLoop); return; } sfPickLoop.t = now; sfAnims(); const dpr = Math.min(2, window.devicePixelRatio || 1), id = G.pair.includes(me.id) ? me.id : G.pair[0];
    L.forEach((el, i) => { const W = el.clientWidth, H = el.clientHeight, c = SF_CH[i]; if (!W) return; if (el.width !== Math.round(W * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); } const x = el.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); const T = 1.9, t = (now / 1000 + i * 0.31) % T, h = H * 0.6, g = H - 6, up = Math.min(H * 0.34, c.jv * 1.7), th = Math.atan2(c.dx, c.dy); let px = W * 0.3, py = 0, a = 'sfgd', r = 0, sx = 1, sy = 1; const dv = up / (c.dy * 7), x1 = Math.min(W * 0.78, W * 0.3 + up * c.dx / c.dy);
      if (t < 0.3) a = 'sfgd'; else if (t < 0.75) { const k = (t - 0.3) / 0.45; py = up * (1 - (1 - k) * (1 - k)); a = 'sfju'; sy = 1.08; } else if (t < 0.85) { py = up; a = 'sfcl'; r = 0.4; } else if (t < 0.85 + dv + 0.12) { const k = Math.min(1, (t - 0.85) / (dv + 0.05)); py = up * (1 - k); px += (x1 - px) * k; a = 'sfdv'; r = th; sx = 0.88; sy = 1.18; if (k < 1) { x.save(); x.translate(px, g - py - h / 2); x.rotate(Math.PI / 2 - th); x.fillStyle = 'rgba(255,255,255,.55)'; for (const d of [-0.25, 0, 0.25]) x.fillRect(-h * 0.95, d * h, h * 0.8, 2.5); x.restore(); } } else { px = x1; a = t < 1.25 ? 'land' : 'sfgd'; }
      bgkE(x, 'rgba(30,16,60,.35)', px, g, h * 0.26, h * 0.06); x.save(); x.translate(px, g - py - h / 2); x.rotate(-r); x.scale(sx, sy); chx2Q(x, id, 0, h / 2, h, { anim: a, t: a === 'sfgd' ? now / 1000 : 0.3, dir: 1, even: true, shadow: false }, 'idle'); x.restore(); });
    requestAnimationFrame(sfPickLoop);
  }

  GAMES.street = {
    icon: '🥋', name: '街头格斗', sub: '滑一下就出招，一对一或一起闯关', tags: ['动作', '对战'], color: '#2f9e44', min: 1, max: 12, chips: false, full: true, fresh: 3, born: '2026-12-29',
    how: `<p>一对一打架，<b>先赢 3 回合</b>。没有按钮，手指在画面上<b>滑一下就出招</b>。</p>
<p><b>往上滑：</b>跳。空中再往上滑，跳更高。</p>
<p><b>空中往下滑：</b>斜斜踩下去，踩到人最痛。踩空了会停一下，对面可以打你。</p>
<p><b>往前滑：</b>往前撞，专门撞站着的人。</p>
<p><b>往后滑：</b>弹开。骗他踩空，再踩回去。</p>
<p><b>大招：</b>打中人会存大招，满了发亮，<b>连点两下</b>放。很痛，可是躲得开。</p>
<p><b>打晕：</b>连续被打会晕，头上转星星。<b>狂点</b>快点醒。</p>
<p><b>六个派别：</b>跳多高、踩多快、大招都不一样。</p>
<p><b>怪规则：</b>有时候会抽到，例如只剩半条血、碰一下就倒。</p>
<p>键盘：W 跳、S 踩、A D 往前往后（方向键也可以），空白键大招。</p>
<p>人多就打擂台：赢的留下，其他人在旁边猜谁赢、丢番茄。</p>
<p><b>🤝 一起闯关（1–6 人）：</b>在设置里选。大家一边，打一波一波的流氓，每 4 关有头目。左右滑是<b>往左右走和撞</b>，跳和踩一样。</p>
<p>队友倒下，<b>站在他旁边</b>就救得起来。全部倒下用一颗心，心用完就输，可以再打这一关。</p>
<p>每过一关选一样本领，越打越强，流氓也越来越难。</p>
<p><b>💥 大混战、两队打：</b>也在设置里，所有人一起上场。</p>`,
    defaults: { mod: 'rand', need: 3, lv: 1, m: '1v1', from: 1, hard: 1 },
    settings(V) {
      const o = gopt(V, 'street'), b = (k, v, t, on) => `<button class="${on ? 'on' : ''}" data-opt="street:${k}:${v}">${t}</button>`, ks = ['half', 'one', 'sup', 'toll', 'moon', 'boun'], top = sqSet(V, o, b); if (o.m && o.m !== '1v1') return top;
      return top + `<label>先赢几回合</label><div class="seg">${b('need', 2, '2 回合', +o.need === 2)}${b('need', 3, '3 回合', +o.need !== 2)}</div><label>怪规则</label><div class="seg">${b('mod', 'rand', '随机抽', o.mod === 'rand')}${b('mod', 'none', '不要', o.mod === 'none')}</div><div class="seg">${ks.slice(0, 3).map(k => b('mod', k, SF_MOD[k][0], o.mod === k)).join('')}</div><div class="seg">${ks.slice(3).map(k => b('mod', k, SF_MOD[k][0], o.mod === k)).join('')}</div><p class="hint">${o.mod === 'rand' ? '第一场正常打，之后每场抽一条。' : SF_MOD[o.mod] && o.mod !== 'none' ? SF_MOD[o.mod][1] : '每场都正常打。'}</p><label>电脑多强</label><div class="seg">${b('lv', 0, '新手', +o.lv === 0)}${b('lv', 1, '普通', +o.lv === 1)}${b('lv', 2, '高手', +o.lv === 2)}</div>`;
    },
    start(st, ids) {
      ids = ids.slice(); const o = gopt(st, 'street'); if (o.m && o.m !== '1v1') return sqStart(st, ids, o); const used = new Set(st.players.map(p => p.name)); let k = 0; if (ids.length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); ids.push(id); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); }
      const prev = st.game === 'street' && st.g && st.g.queue ? st.g : null; let queue = prev ? prev.queue.filter(id => ids.includes(id)) : shuffle(ids.slice()); ids.forEach(id => !queue.includes(id) && queue.push(id));
      let pair; if (prev && prev.win && ids.includes(prev.win)) { const ch = queue.filter(id => id !== prev.win); pair = [prev.win, ch[0]]; queue = [...ch.slice(1), ch[0], prev.win].filter((v, i, a) => a.indexOf(v) === i); } else { if (!prev) queue.sort((a, b) => isBot(a) - isBot(b)); pair = queue.slice(0, 2); queue = [...queue.slice(2), ...pair]; } // 第一场先给真人打
      const ch = {}, picked = {}, N = SF_CH.length; pair.forEach((id, i) => { ch[id] = prev && prev.ch && prev.ch[id] != null && SF_CH[prev.ch[id]] ? prev.ch[id] : isBot(id) ? Math.floor(Math.random() * N) : i; if (isBot(id)) picked[id] = 1; });
      const ks = ['none', 'half', 'one', 'sup', 'toll', 'moon', 'boun'].filter(m => !prev || m !== prev.mod), mod = o.mod === 'rand' ? (prev && prev.v === 2 ? ks[Math.floor(Math.random() * ks.length)] : 'none') : SF_MOD[o.mod] ? o.mod : 'none';
      return { v: 2, ids, pair, queue, ch, ph: 'pick', picked, round: 1, wins: {}, roundWin: {}, seed: Math.floor(Math.random() * 1e9), t0: rNow(), mod, lv: clamp(+o.lv || 0, 0, 2), need: +o.need === 2 ? 2 : SF.WINS, auto: {}, bet: {} };
    },
    view: st => st.g, stop() { sfStop(); sqStop(); }, onMsg(m) { if (/^sq/.test(m.t)) sqMsg(m); else sfMsg(m); },
    acts: {
      pick(c) { save(st => { const g = st.g; if (g.ph !== 'pick' || !g.pair.includes(me.id)) return false; g.ch[me.id] = c; g.picked[me.id] = 1; if (g.pair.every(id => g.picked[id])) g.ph = 'fight'; }); },
      bet(id) { save(st => { const g = st.g; if (g.ph !== 'pick' || g.pair.includes(me.id) || !g.pair.includes(id) || g.bet[me.id] === id) return false; g.bet[me.id] = id; }); },
    },
    render(V) {
      const g = V.g, A = this.acts; if (g.v === 3) { sfStop(); return sqRender(V); } sqStop(); if (g.v !== 2) { sfStop(); return { html: `<div class="spy"><div class="spy-t">🥋 街头格斗改版了</div><p class="hint center">这一局是旧版的手机开的。请房主先按「有新版」更新，再开一局。</p>${role === 'host' ? '<button class="btn" id="sfLobby">回大厅</button>' : ''}</div>`, bind() { on('sfLobby', lobby.toLobby); } }; }
      const inPair = g.pair.includes(V.you), M = SF_MOD[g.mod] && g.mod !== 'none' ? SF_MOD[g.mod] : null, rule = M ? `<div class="sf-rule"><b>怪规则 · ${M[0]}</b><span>${M[1]}</span></div>` : '';
      if (g.ph === 'pick') {
        const my = g.ch[V.you], K = V.streetKing;
        return { html: `<div class="sf-pick"><div class="sf-l"><div class="sf-vs">${g.pair.map(id => `<div style="--c:${pcolor(id)}">${g.picked[id] && !isBot(id) ? '<em>选好了</em>' : ''}<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""><b>${esc(pname(id))}<small>${K && K.id === id ? `👑 连赢 ${K.n} 场` : SF_CH[g.ch[id]].n}</small></b></div>`).join('')}<i>VS</i></div><div class="sf-bar"><i id="sfBr"></i></div>${rule}</div><div class="sf-r">${inPair ? `<div class="spy-t">${g.picked[V.you] ? '等对手选' : '选你的派别'}</div><div class="sf-ch">${SF_CH.map((c, i) => `<button class="sf-c ${my === i && g.picked[V.you] ? 'on' : ''}" data-c="${i}" style="--c:${c.c}"><canvas></canvas><span>${c.n}</span><small>${c.tip}</small></button>`).join('')}</div>` : `<div class="spy-t">猜谁赢</div><div class="sf-bet">${g.pair.map(id => `<button data-b="${id}" class="${g.bet[V.you] === id ? 'on' : ''}" style="--c:${pcolor(id)}">${esc(pname(id))}</button>`).join('')}</div><p class="hint center">赢的留下。排队：${g.queue.filter(id => !g.pair.includes(id)).map(pname).map(esc).join(' → ')}</p>`}</div></div>`,
          bind() { const b = $('#sfBr'); if (b) b.style.animationDelay = `-${clamp(rNow() - g.t0, 0, 10000)}ms`; hostLoop('street', sfHost, 150); $$('.sf-vs img').forEach((e, i) => chxImgSoon(g.pair[i], 220, i ? 'angry' : 'smug', u => { e.src = u; })); $$('.sf-bet button').forEach(e => (e.onclick = () => { sfx.tap(); A.bet(e.dataset.b); })); if (inPair) { $$('.sf-c').forEach(e => (e.onclick = () => { sfx.tap(); A.pick(+e.dataset.c); })); requestAnimationFrame(sfPickLoop); } if (!sf || sf.key !== code + ':' + V.gid + ':' + g.seed) sfSetup(V); } };
      }
      const done = g.ph === 'over', nx = g.queue.find(id => id !== g.win && !g.pair.includes(id)) || g.pair.find(id => id !== g.win), K = V.streetKing, hit = done ? Object.keys(g.bet || {}).filter(id => g.bet[id] === g.win) : [];
      const end = done ? `<div class="endcard ${sf && sf.L && sf.round === g.round ? 'late' : ''}"><h3>🏆 ${esc(pname(g.win))} 赢了</h3><div class="sub">${g.wins[g.win] || 0} : ${g.wins[sfOpp(g, g.win)] || 0}${K && K.id === g.win && K.n > 1 ? `　连赢 ${K.n} 场！` : ''}</div>${[g.win, sfOpp(g, g.win)].map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${i ? '🥈' : '🥇'}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${SF_CH[g.ch[id]].n}</b></div>`).join('')}${hit.length ? `<p class="hint">🎯 猜中的：${hit.map(pname).map(esc).join('、')}</p>` : ''}<p class="hint">下一场：${esc(pname(g.win))} 🆚 ${esc(pname(nx))}</p><div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="sfNext">下一场</button><button class="btn" id="sfCo">🤝 大家一起闯关</button><button class="btn" id="sfLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '', need = g.need || SF.WINS;
      return {
        html: `<div class="cv" id="sfcv"><div class="sf-pad" id="sfPad"></div><div class="sf-hud" id="sfHud"><div class="sf-th" id="sfTh"></div>${g.pair.map((id, i) => `<div class="sf-nt" id="sfN${i}" style="--c:${pcolor(id)}"><span>${id === V.you ? '你' : esc(pname(id))}</span></div>`).join('')}<div class="sf-top">${g.pair.map((id, i) => `<div class="sf-p ${i ? 'r' : 'l'}" id="sfP${i}" style="--c:${pcolor(id)}"><img id="sfF${i}" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""><div class="sf-nm"><b>${esc(pname(id))}</b>${Array.from({ length: need }, (_, k) => `<i class="${k < (g.wins[id] || 0) ? 'on' : ''}"></i>`).join('')}</div><div class="sf-hp"><i id="sfW${i}"></i><i id="sfH${i}"></i></div><div class="sf-mt"><i id="sfM${i}"></i></div></div>`).join(`<div class="sf-tm" id="sfTm"><span>45</span><small>第 ${g.round} 回合</small></div>`)}</div>${M ? `<div class="sf-mod">${M[0]}</div>` : ''}<div class="sf-cb l" id="sfCb0"></div><div class="sf-cb r" id="sfCb1"></div><div class="sf-sp" id="sfSp"></div><div class="sf-wd" id="sfWd"></div><div class="sf-wt" id="sfWt"></div><div class="sf-ht" id="sfHt"></div></div>${!inPair && !done ? `<div class="sf-see">${['🍅', '🥚', '🎈', '👏'].map((e, i) => `<button data-e="${i}">${e}</button>`).join('')}</div>` : ''}${end}</div>`,
        bind() {
          const s = sfSetup(V), cv = $('#sfcv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.hudK = {}; sfBind(s); if (s.wd) sfWord(s.wd.h, s.wd.ms, performance.now() - s.wd.t0); hostLoop('street', sfHost, 150); on('sfNext', lobby.start); on('sfCo', () => { save(st => { st.opts = { ...(st.opts || {}), street: { ...((st.opts || {}).street || {}), m: 'co' } }; }); lobby.start(); }); on('sfLobby', lobby.toLobby);
          $$('.sf-see button').forEach(e => (e.onclick = () => { const t = performance.now(); if (t - (s.thT || 0) < 800) return; s.thT = t; sfThrow(me.id, +e.dataset.e); bcast({ t: 'sft', id: me.id, e: +e.dataset.e }); }));
          if (done && fx.once('sfdone:' + g.seed)) setTimeout(() => { if (inPair ? g.win === V.you : g.bet[V.you] === g.win) { sfx.big(); fx.confetti(); } else if (inPair) sfx.lose(); else sfx.win(); }, 1200);
        },
      };
    },
  };
