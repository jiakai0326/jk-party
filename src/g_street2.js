  // ═════════ 🥋 街头格斗 · 大家一起打（2027-01-02）：一起闯关（1–6 个人打一波一波）、大混战（各打各 / 两队）═════════
  // 一对一那个在 g_street.js，规则一格都没有动（旧版手机混在一起也对得上）。这里是另一套规则：很多个人 + 敌人 + 东西 + 机关。g.v === 3。
  //
  // 【网络】跟一对一同一个想法：只送「第几格、按了什么」，每台手机自己算，算法一样所以画面一样。不同的是没有人要等谁：
  // 1. 敌人、电脑队友、掉下来的东西全部在公式里面（随机数也放在 s.rs），不用送。
  // 2. 自己的按键马上动。别人的晚到就倒回那一格重算（每 4 格存一份，最多 4 秒；更早的从 10 秒一份的存档算起）。
  // 3. g.cap = 队长的手机：他的格数是准的，大家跟着他；他收到的按键晚过 SQ.W 格就改成「现在」，再把最后的名单送回给大家。一个人断线不会停住其他人。
  // 4. 有人不见 4 秒：队长写一条「这个人给电脑打」进按键清单（第 n 条频道），所有手机在同一格换手；他回来、或一滑，就还给他。
  // 5. 队长自己不见 3 秒：下一个人接手（写 g.cap），手上本来就有同一份，接着打。跟房主是谁没有关系。
  /* SQ-SIM 开始：这一段不可以用浏览器的东西，test/t_street_co.js 会接在 SF-SIM 后面直接拿去跑 */
  const SQ = { X: 7, INTRO: 130, DOWN: 600, REV: 70, W: 45, MAXP: 6, HEART: 3, VS: 120 };
  const SQ_UP = [
    { k: 'pow', e: '💪', n: '大力', t: '打人更痛 +18%', m: 3 }, { k: 'hp', e: '🧱', n: '厚皮', t: '血多 25', m: 3 }, { k: 'jump', e: '🪽', n: '再跳一下', t: '空中可以多跳一次', m: 2 },
    { k: 'suck', e: '🍜', n: '越打越饱', t: '打倒一个补 7 血', m: 2 }, { k: 'fast', e: '👟', n: '快脚', t: '撞和踩都更快更远', m: 2 }, { k: 'rage', e: '⚡', n: '大招快', t: '大招格涨快 40%', m: 2 },
    { k: 'boom', e: '💥', n: '落地震一震', t: '踩下去会震倒旁边的', m: 2 }, { k: 'back', e: '🦔', n: '不好惹', t: '被打的时候弹开旁边的', m: 2 }, { k: 'luck', e: '🍀', n: '好运', t: '掉更多好东西', m: 2 },
    { k: 'aid', e: '🩹', n: '急救员', t: '救人快一倍，救起来血更多', m: 1 }, { k: 'iron', e: '🛡️', n: '铁肩膀', t: '撞人更痛，锅盖也挡不住', m: 2 }, { k: 'chain', e: '🦘', n: '连踩王', t: '脚不落地一直踩，越踩越痛', m: 2 },
  ];
  // 敌人：hp 血、sp 走多快、dm 打多痛、h 高、w 一半宽、wu 出手前几格、rc 出手后几格、kb 会被打飞多远
  const SQ_MK = {
    thug: { n: '小混混', ch: 'fox', hp: 30, sp: 2, dm: 11, h: 1.55, w: 0.36, wu: 25, rc: 24, kb: 1 },
    jump: { n: '跳跳', ch: 'frog', hp: 26, sp: 2.1, dm: 12, h: 1.35, w: 0.36, wu: 26, rc: 40, kb: 1.15 },
    slip: { n: '拖鞋阿姨', ch: 'cat', hp: 24, sp: 1.8, dm: 10, h: 1.5, w: 0.34, wu: 32, rc: 34, kb: 1.1 },
    tank: { n: '大只佬', ch: 'panda', hp: 135, sp: 1.2, dm: 19, h: 2.05, w: 0.56, wu: 46, rc: 56, kb: 0 },
    lid: { n: '锅盖兵', ch: 'can', hp: 44, sp: 1.6, dm: 12, h: 1.6, w: 0.4, wu: 28, rc: 42, kb: 0.8 },
    bomb: { n: '鞭炮仔', ch: 'bunny', hp: 9, sp: 3.1, dm: 18, h: 1.3, w: 0.34, wu: 0, rc: 0, kb: 1.9 },
    b1: { n: '炒锅大佬', ch: 'panda', hp: 1150, sp: 1.3, dm: 19, h: 2.9, w: 0.8, wu: 50, rc: 40, kb: 0, boss: ['slam', 'spin', 'chg', 'thr'] },
    b2: { n: '铁罐队长', ch: 'can', hp: 1500, sp: 1.45, dm: 20, h: 2.8, w: 0.78, wu: 46, rc: 36, kb: 0, boss: ['chg', 'rain', 'spin', 'thr', 'call'] },
    b3: { n: '虎姐', ch: 'tiger', hp: 2000, sp: 1.7, dm: 21, h: 2.9, w: 0.78, wu: 40, rc: 30, kb: 0, boss: ['slam', 'rain', 'spin', 'chg', 'call'] },
  };
  // 关：一波一波。数字是 3 个人左右的量，人多人少会再乘
  const SQ_LV = [
    { n: '夜市收摊', w: [{ thug: 3 }, { thug: 4 }, { thug: 5 }] }, { n: '跳来跳去', w: [{ thug: 3, jump: 1 }, { jump: 4 }, { thug: 3, jump: 3 }] }, { n: '拖鞋飞来', w: [{ thug: 2, slip: 2 }, { jump: 3, slip: 2 }, { thug: 4, slip: 3 }] }, { n: '炒锅大佬', w: [{ thug: 4, slip: 1 }, { b1: 1 }] },
    { n: '巴士开动', w: [{ tank: 1, thug: 3 }, { lid: 3, slip: 2 }, { tank: 1, jump: 4 }] }, { n: '鞭炮不要停', w: [{ bomb: 2, thug: 4 }, { bomb: 3, lid: 3 }, { tank: 2, bomb: 3, slip: 2 }] }, { n: '锅盖阵', w: [{ lid: 4, slip: 2 }, { jump: 5, bomb: 3 }, { tank: 2, lid: 3 }] }, { n: '铁罐队长', w: [{ bomb: 3, thug: 4 }, { b2: 1 }] },
    { n: '双塔前面', w: [{ thug: 5, slip: 3 }, { tank: 2, bomb: 3 }, { lid: 4, jump: 3 }] }, { n: '喷水池', w: [{ jump: 7 }, { bomb: 5, slip: 3, lid: 1 }, { tank: 3, lid: 3 }] }, { n: '全部一起来', w: [{ lid: 4, slip: 3 }, { tank: 3, jump: 4 }, { thug: 6, bomb: 4, slip: 3 }] }, { n: '虎姐', w: [{ tank: 2, lid: 3 }, { b3: 1 }] },
  ];
  const SQ_VEN = ['老街夜市', '巴士顶', '双塔前面'], sqVen = lv => Math.floor((lv - 1) / 4) % 3, sqCh = lv => Math.floor((lv - 1) / 4); // 第几关在哪里
  // 随机数 = 种子 + 第几格 + 谁 + 第几次问。不是排队拿的：别人的按键晚到要重算时，没有关系的敌人不会跟着乱变
  const sqR = s => { let t = (s.rs ^ Math.imul(s.k + 1, 0x9e3779b1) ^ Math.imul(s.ro + 7, 0x85ebca6b) ^ Math.imul(++s.rc, 0xc2b2ae35)) | 0; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; t = Math.imul(t ^ (t >>> 13), 0x5bd1e995); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function sqWaves(C) { // 这一关有哪几波：[[种类, 种类, …], …]
    const n = C.ch.length, k = [0.9, 1.4, 1.85, 2.3, 2.75, 3.1][Math.min(5, n - 1)], L = []; let W;
    if (C.lv <= SQ_LV.length) W = SQ_LV[C.lv - 1].w; else { // 无尽：照号码生，越来越多；每 4 关一个头目
      const R = { rs: (C.lv * 7919 + 13) | 0, k: 0, ro: 0, rc: 0 }, x = C.lv - SQ_LV.length, ks = ['thug', 'jump', 'slip', 'tank', 'lid', 'bomb']; W = []; const nw = C.lv % 4 ? 3 : 1; for (let i = 0; i < nw; i++) { const o = {}; let b = 7 + x * 0.55 + i; while (b > 0) { const q = ks[Math.floor(sqR(R) * 6)], c = q === 'tank' ? 3 : q === 'lid' ? 1.6 : 1; o[q] = (o[q] || 0) + 1; b -= c; } W.push(o); } if (C.lv % 4 === 0) W.push({ ['b' + (sqCh(C.lv) % 3 + 1)]: 1, ...(x > 7 ? { ['b' + ((sqCh(C.lv) + 1) % 3 + 1)]: 1 } : {}) }); }
    for (const o of W) { const q = []; for (const t in o) { const c = SQ_MK[t].boss ? o[t] : Math.max(1, Math.round(o[t] * k)); for (let i = 0; i < c; i++) q.push(t); } for (let i = 0, j = 0; i < q.length; i++) { j = (i * 7 + C.lv * 3) % q.length; const z = q[i]; q[i] = q[j]; q[j] = z; } L.push(q); } return L;
  }
  const sqU = (C, i, k) => ((C.up && C.up[i]) || {})[k] || 0;
  const sqMx = (C, i) => SF.HP + 25 * sqU(C, i, 'hp');
  const sqMan = (C, i, n) => ({ i, tm: C.tm ? C.tm[i] : 0, x: C.mode === 'vs' ? (n < 2 ? 0 : -5.2 + 10.4 * i / (n - 1)) : -1.1 * (n - 1) / 2 + 1.1 * i, y: 0, px: 0, py: 0, vx: 0, vy: 0, f: C.mode === 'vs' && i >= n / 2 ? -1 : 1, st: 'idle', t: 0, hp: sqMx(C, i), mt: 0, j: 0, bd: 0, iv: 0, hk: 0, hl: [], y0: 0, tx: 0, big: 0, sf: 0, q: '', qt: 0, fz: 0, n: 0, wl: 0, cb: 0, cg: 0, wp: 0, wn: 0, dn: 0, rv: 0, by: -1, ai: C.ai ? C.ai[i] : 0, no: 0, bw: 0, lf: SQ.HEART, kd: 0, dg: 0, sv: 0, fl: 0, mc: 0, ho: 0 });
  function sqNew(C) { const n = C.ch.length, s = { k: 0, rs: (C.sd | 0) || 1, ro: 0, rc: 0, ov: 0, ok: 0, he: C.he == null ? SQ.HEART : C.he, wv: -1, wt: 0, sp: [], sw: 0, id: 0, p: [], m: [], pr: [], it: [], nf: 0 }; for (let i = 0; i < n; i++) { const p = sqMan(C, i, n); p.px = p.x; s.p.push(p); } return s; }
  const sqCopy = s => ({ ...s, sp: s.sp.slice(), p: s.p.map(p => ({ ...p, hl: p.hl.length ? p.hl.slice() : [] })), m: s.m.map(m => ({ ...m })), pr: s.pr.map(q => ({ ...q, h: q.h && q.h.length ? q.h.slice() : [] })), it: s.it.map(q => ({ ...q })) });
  const sqUpOk = p => p.st !== 'down' && p.st !== 'out'; // 站得起来的
  const sqBig = p => (p.big > 0 ? 1.55 : 1), sqTall = p => (p.st === 'dash' || p.st === 'dash0' ? 1.02 : p.st === 'duck' ? 0.78 : p.st === 'dive' || p.st === 'land' ? 1.25 : 1.62) * (p.big > 0 ? 1.55 : 1);
  const sqOpen = p => p.iv <= 0 && p.st !== 'hurt' && p.st !== 'down' && p.st !== 'out' && p.st !== 'sup';
  const sqAtk = p => (p.st === 'dive' && !p.hk ? 2 : p.st === 'dash' ? 1 : 0);
  const sqLive = m => m.st !== 'ko';
  function sqFoes(s, p) { const L = []; for (const m of s.m) if (m.st !== 'ko') L.push(m); for (const o of s.p) if (o.tm !== p.tm && sqUpOk(o)) L.push(o); return L; }
  function sqNear(s, p) { let b = null, d = 1e9; for (const m of s.m) if (m.st !== 'ko') { const e = Math.abs(m.x - p.x) + Math.abs(m.y - p.y) * 0.3; if (e < d) { d = e; b = m; } } for (const o of s.p) if (o.tm !== p.tm && sqUpOk(o)) { const e = Math.abs(o.x - p.x) + Math.abs(o.y - p.y) * 0.3; if (e < d) { d = e; b = o; } } return b; }
  function sqSide(s, p, d) { let any = 0; for (const m of s.m) if (m.st !== 'ko') { any = 1; if ((m.x - p.x) * d > -0.35) return 1; } for (const o of s.p) if (o.tm !== p.tm && sqUpOk(o)) { any = 1; if ((o.x - p.x) * d > -0.35) return 1; } return any ? 0 : 1; } // 那一边有没有敌人（全场没有敌人 = 当作有，可以一直往那边跑）
  function sqDo(s, i, a, C, ev) { // 一个按键。做得到回 1，现在不能做回 0（等一下马上做）
    const p = s.p[i], c = SF_CH[C.ch[i]], g = p.y <= 0; if (!sqUpOk(p) || a === 'm') return 1;
    if (!(p.st === 'idle' || p.st === 'jump' || p.st === 'duck' || (p.st === 'back' && p.t > 5))) return 0;
    const o = sqNear(s, p), to = o && o.x !== p.x ? (o.x > p.x ? 1 : -1) : p.f;
    if (a === 'p') { if (p.mt < 100) return 1; p.mt = 0; p.st = 'sup'; p.t = 0; p.sf = 0; p.hk = 0; p.hl = []; p.f = to; p.vx = p.vy = 0; p.iv = 20; ev('super', i); return 1; }
    if (a === 'u') { const mj = 1 + sqU(C, i, 'jump'); if (!g && p.j >= mj) return 1; if (g) { p.vy = c.jv; p.vx *= 0.45; p.j = 0; p.bd = 0; } else { p.vy = c.j2; p.vx *= 0.5; p.j++; } p.y = Math.max(p.y, 0.001); p.st = 'jump'; p.t = 0; ev(g ? 'jump' : 'jump2', i); return 1; }
    const d = a === 'l' ? -1 : a === 'r' ? 1 : to, fwd = a === 'd' || sqSide(s, p, d);
    if (!g && fwd) { if (p.y < 0.3 && p.vy > 0) return 0; p.st = 'dive0'; p.t = 0; p.f = d; p.vx = p.f * 1.2; p.vy = 1.4; p.hk = 0; p.hl = []; ev('dive', i); return 1; }
    if (a === 'd') { p.st = 'duck'; p.t = 0; p.vx = 0; return 1; }
    if (fwd) { p.f = d; if (p.wp === 2) { p.st = 'land'; p.t = 2; p.hk = 1; s.pr.push({ k: 'dur', b: i, x: p.x + d * 0.5, y: 1.1, vx: d * 9.5, vy: 3.2, t: 0, h: [] }); if (--p.wn <= 0) p.wp = 0; ev('throw', i); return 1; } p.st = 'dash0'; p.t = 0; p.vx = 0; p.hk = 0; p.hl = []; ev('dash', i); return 1; }
    if (!g) { if (p.bd) return 1; p.bd = 1; p.vx = d * c.bk * 0.78; p.vy = Math.max(p.vy * 0.4, 3.4); p.st = 'back'; p.t = 0; p.f = to; ev('back', i); return 1; }
    p.st = 'back'; p.t = 0; p.vx = d * c.bk; p.vy = 5.4; p.y = 0.001; p.j = 0; p.bd = 0; p.f = to; ev('back', i); return 1;
  }
  const sqMeter = (C, p, v) => { p.mt = Math.min(100, p.mt + v * (1 + 0.4 * sqU(C, p.i, 'rage'))); };
  function sqHurt(s, i, dm, dir, kx, ky, C, ev, by, kind) { // 玩家被打。by = 谁（玩家号码，-1 = 敌人 / 机关）
    const p = s.p[i]; if (!sqOpen(p)) return 0; if (p.big > 0) dm *= 0.5; if (C.lv > 4 && (kind === 'mob' || kind === 'mslip') && C.mode !== 'vs') dm *= 1.2; if (C.mode !== 'vs') dm *= C.dk || 1; else if (C.tb) dm *= C.tb[p.tm] || 1; dm = Math.round(dm * 10) / 10;
    p.hp = Math.max(0, Math.round((p.hp - dm) * 10) / 10); p.n++; p.cb = 0; sqMeter(C, p, 6); ev('ouch', i, kind || 0, Math.min(dm, 99), dir); if (by >= 0) { const o = s.p[by]; o.dg += dm; sqMeter(C, o, 11); }
    const bk = sqU(C, i, 'back'); if (bk) { ev('spike', i); for (const m of s.m) if (m.st !== 'ko' && Math.abs(m.x - p.x) < 1.6 && m.y < 1.6) sqMob(s, m, 9 * bk, m.x >= p.x ? 1 : -1, 5, 5, C, ev, i, 'back'); }
    if (p.hp <= 0) { p.st = 'down'; p.t = 0; p.vx = dir * 5.5; p.vy = 7; p.y = Math.max(p.y, 0.001); p.big = 0; p.wp = 0; p.fz = 8; p.rv = 0; p.fl++; if (C.mode === 'vs') { p.lf--; p.dn = 100; if (by >= 0) s.p[by].kd++; } else p.dn = SQ.DOWN; ev('down', i, by); return 1; }
    if (p.big > 0) { p.iv = 20; p.vx = dir * 2; return 1; }
    p.st = 'hurt'; p.t = 0; p.vx = dir * kx; p.vy = ky; p.y = Math.max(p.y, 0.001); p.wl = 0; p.q = ''; p.fz = 5; return 1;
  }
  function sqMob(s, m, dm, dir, kx, ky, C, ev, by, kind) { // 敌人被打
    const K = SQ_MK[m.k]; if (m.st === 'ko' || (m.st === 'in' && m.y > 3)) return 0; if (m.st === 'diz') dm *= 1.6; dm = Math.round(dm * 10) / 10; const p = by >= 0 ? s.p[by] : null; if (p) { p.dg += Math.min(dm, m.hp); sqMeter(C, p, kind === 'sup' ? 0 : K.boss ? 6 : 5); p.ho = s.k; }
    m.hp = Math.round((m.hp - dm) * 10) / 10; m.fl = 6; m.fz = K.boss || !K.kb ? 0 : kind === 'sup' ? 8 : 6; ev('hit', m.id, kind, Math.min(dm, 999), dir);
    if (m.k === 'bomb') { m.fu = Math.min(m.fu, 46); if (m.hp <= 0) { m.hp = 0.1; m.by = by; } m.by = by; m.st = 'hurt'; m.t = 0; m.vx = dir * kx * K.kb; m.vy = ky; m.y = Math.max(m.y, 0.001); return 1; } // 不会当场倒：飞出去再炸
    if (m.hp <= 0) { m.st = 'ko'; m.t = 0; m.vx = dir * (K.boss ? 3 : 8.5); m.vy = K.boss ? 6 : 8; m.y = Math.max(m.y, 0.001); if (p) { p.kd++; const h = sqU(C, by, 'suck'); if (h && sqUpOk(p)) p.hp = Math.min(sqMx(C, by), p.hp + 7 * h); } ev('mko', m.id, K.boss ? 1 : 0, by); sqDrop(s, m, C, by, ev); return 1; }
    if (K.boss) { m.po += dm; if (m.po > m.mx * 0.24 && m.st !== 'diz') { m.po = 0; m.st = 'diz'; m.t = 0; m.vx = 0; m.y > 0 && (m.vy = Math.min(0, m.vy)); ev('diz', m.id); } return 1; }
    if (!K.kb) { m.po += kind === 'dash' ? 0.5 : kind === 'dive' ? 1 : 3; if (m.po >= 3) { m.po = 0; m.st = 'hurt'; m.t = 0; m.vx = dir * 2.5; m.vy = 3; m.y = Math.max(m.y, 0.001); } return 1; }
    if (kind !== 'sup' && kind !== 'blast' && kind !== 'dur' && (m.st === 'atk' || (m.st === 'wu' && m.t > K.wu * (C.wk || 1) - 9))) { m.fz = 3; return 1; } // 已经出手了（全身发红）：打得到，但是停不下来
    m.st = 'hurt'; m.t = 0; m.vx = dir * kx * K.kb; m.vy = ky; m.y = Math.max(m.y, 0.001); return 1;
  }
  function sqDrop(s, m, C, by, ev) { s.ro = 3000 + m.id; s.rc = 0; const K = SQ_MK[m.k], L = by >= 0 ? sqU(C, by, 'luck') : 0, r = sqR(s); if (K.boss) { for (let j = 0; j < 3; j++) s.it.push({ k: 'teh', x: m.x + (j - 1) * 0.9, y: 1.4, vy: 5, t: 0 }); return; } if (r < (m.k === 'tank' ? 0.9 : 0.17) + 0.14 * L) { const q = sqR(s); s.it.push({ k: q < 0.46 ? 'teh' : q < 0.66 ? 'chair' : q < 0.86 ? 'dur' : 'star', x: m.x, y: 1, vy: 5, t: 0 }); } }
  function sqShock(s, i, x, r, dm, C, ev, kind) { // 玩家 i 震一圈
    const p = s.p[i]; for (const m of s.m) if (m.st !== 'ko' && Math.abs(m.x - x) < r + SQ_MK[m.k].w && m.y < 1.1) sqMob(s, m, dm, m.x >= x ? 1 : -1, 6.5, 7, C, ev, i, kind); for (const o of s.p) if (o.tm !== p.tm && Math.abs(o.x - x) < r + 0.3 && o.y < 0.9) sqHurt(s, o.i, dm * 0.7, o.x >= x ? 1 : -1, 6.5, 7, C, ev, i, 'sup');
  }
  function sqBody(s, p, w, h, dm, kx, ky, C, ev) { // 大招用身体撞：每个敌人一次
    let n = 0; for (const m of s.m) { const K = SQ_MK[m.k]; if (m.st === 'ko' || p.hl.includes(m.id)) continue; if (Math.abs(m.x - p.x) < w + K.w && m.y < p.y + h && m.y + K.h > p.y) { p.hl.push(m.id); n += sqMob(s, m, dm, m.x >= p.x ? 1 : -1, kx, ky, C, ev, p.i, 'sup'); } } for (const o of s.p) if (o.tm !== p.tm && !p.hl.includes(-1 - o.i) && Math.abs(o.x - p.x) < w + 0.36 && o.y < p.y + h && o.y + sqTall(o) > p.y) { p.hl.push(-1 - o.i); n += sqHurt(s, o.i, dm * 0.75, o.x >= p.x ? 1 : -1, kx, ky, C, ev, p.i, 'sup'); } return n;
  }
  function sqSup(s, i, C, ev) { // 大招（跟一对一同一套，改成打很多个）
    const p = s.p[i], c = SF_CH[C.ch[i]], t = p.t, D = 1 / 60, o = sqNear(s, p), P = c.pow * (1 + 0.18 * sqU(C, i, 'pow')), end = () => { p.st = p.y > 0 ? 'jump' : 'land'; p.t = 0; p.sf = 0; p.j = 1; p.hk = 1; p.iv = 24; }; p.iv = 3; if (t < 16) { p.vx = 0; p.vy = 0; return; }
    const u = t - 16; if (c.sup === 'slam') { if (u === 0) { p.vy = 17; p.y = 0.01; } if (u < 24 && o) p.tx = o.x; else if (!o) p.tx = p.x; p.vx = Math.max(-11, Math.min(11, (p.tx - p.x) * 4)); p.vy -= (u < 26 ? 34 : 64) * D; if (u > 6 && p.y <= 0) { p.y = 0; p.vx = p.vy = 0; ev('slam', i, p.x); sqShock(s, i, p.x, 2.5, 36 * P, C, ev, 'sup'); for (const d of [-1, 1]) s.pr.push({ k: 'wave', b: i, x: p.x + d * 1.6, y: 0, d, t: 0, h: s.m.map(m => m.id) }); end(); } }
    else if (c.sup === 'rush') { if (u === 0) { ev('rush', i); p.f = o ? (o.x >= p.x ? 1 : -1) : p.f; } p.vx = p.f * 21; p.vy = 0; p.y = Math.max(p.y - 0.1, 0.18); sqBody(s, p, 0.9, 1.7, 34 * P, 9, 8, C, ev); const w = p.f > 0 ? p.x >= SQ.X - 0.05 : p.x <= -SQ.X + 0.05; if (w && !p.sf) { p.sf = 1; p.f = -p.f; p.hl = []; } else if ((w && p.sf) || u > 70) { p.vx = 0; end(); } }
    else if (c.sup === 'twist') { p.vx = 0; p.vy = p.y > 0 ? p.vy - 30 * D : 0; if (u === 6) { ev('twist', i); for (const d of [-1, 1]) s.pr.push({ k: 'twist', b: i, x: p.x + d * 0.7, y: 0, d, t: 0, h: [] }); } if (u > 22) end(); }
    else if (c.sup === 'rain') { p.vx = 0; p.vy = p.y > 0 ? p.vy - 30 * D : 0; if (u % 5 === 0 && u < 50) { const L = sqFoes(s, p), q = L.length ? L[Math.floor(sqR(s) * L.length)] : null; s.pr.push({ k: 'slipr', b: i, x: Math.max(-SQ.X, Math.min(SQ.X, q ? q.x + q.vx * 0.15 + (sqR(s) - 0.5) * 0.6 : p.x + (sqR(s) - 0.5) * 6)), y: 6.4, t: 0, h: [] }); ev('throw', i); } if (u > 52) end(); }
    else if (c.sup === 'drop') { if (u < 10) { p.vy = 34; p.vx = 0; } else if (u < 42) { p.sf = 9; p.y = 8; p.vy = 0; p.vx = o ? Math.max(-14, Math.min(14, (o.x - p.x) * 9)) : 0; if (u > 34) p.vx = 0; } else { p.sf = 0; p.vx = 0; p.vy = -25; if (u === 42) ev('fall', i); if (p.y <= 0.45) { p.y = 0; p.vy = 0; ev('slam', i, p.x); sqShock(s, i, p.x, 2.3, 46 * P, C, ev, 'sup'); end(); } } }
    else { p.vx = 0; if (u === 1) { p.big = C.mode === 'vs' ? 260 : 430; ev('big', i); sqShock(s, i, p.x, 1.8, 14 * P, C, ev, 'sup'); } p.vy = p.y > 0 ? p.vy - 30 * D : 0; if (u > 8) end(); }
  }
  function sqPlayer(s, i, C, ev) { // 每个人走一格
    s.ro = 2000 + i; s.rc = 0; const p = s.p[i], c = SF_CH[C.ch[i]], D = 1 / 60, fs = 1 + 0.16 * sqU(C, i, 'fast'); p.px = p.x; p.py = p.y; if (p.fz > 0) { p.fz--; return; } p.t++; if (p.iv > 0) p.iv--; if (p.big > 0 && p.st !== 'sup') { p.big--; if (!p.big) ev('small', i); }
    if (p.y <= 0 && p.st !== 'dive') { if (++p.cg > 26) p.cb = 0; } else p.cg = 0;
    if (p.st === 'out') return; const o = p.st === 'idle' || p.st === 'jump' ? sqNear(s, p) : null, face = () => { if (o && Math.abs(o.x - p.x) > 0.05) p.f = o.x > p.x ? 1 : -1; };
    if (p.st === 'idle') { p.vx *= 0.8; p.vy = 0; face(); }
    else if (p.st === 'duck') { p.vx = 0; if (p.t > 30) { p.st = 'idle'; p.t = 0; } }
    else if (p.st === 'jump') { p.vy -= c.g * D; face(); }
    else if (p.st === 'back') p.vy -= (p.bd ? c.g : 34) * D;
    else if (p.st === 'dive0') { p.vy -= 10 * D; if (p.t > 4) { p.st = 'dive'; p.t = 0; p.y0 = p.y; p.vx = p.f * c.dx * c.ds * fs; p.vy = -c.dy * c.ds * fs; } }
    else if (p.st === 'dash0') { if (p.t > 3) { p.st = 'dash'; p.t = 0; p.vx = p.f * c.ps * fs; } }
    else if (p.st === 'dash') { if (p.t > 10) { p.st = 'dashr'; p.t = 0; p.vx *= 0.35; } }
    else if (p.st === 'dashr') { p.vx *= 0.82; if (p.t > 7) { p.st = 'idle'; p.t = 0; } }
    else if (p.st === 'land') { p.vx *= 0.8; if (p.t > (p.hk ? 5 : 10)) { p.st = 'idle'; p.t = 0; } }
    else if (p.st === 'hurt') p.vy -= 27 * D;
    else if (p.st === 'sup') sqSup(s, i, C, ev);
    else if (p.st === 'down') { p.vy -= 24 * D; if (p.y <= 0) p.vx *= 0.88; sqDown(s, i, C, ev); }
    p.x += p.vx * D; p.y += p.vy * D; if (p.x > SQ.X || p.x < -SQ.X) { const d = p.x > 0 ? 1 : -1; p.x = d * SQ.X; if (p.st === 'hurt' && !p.wl && p.vx * d > 3) { p.wl = 1; p.vx *= -0.45; p.vy = Math.max(p.vy, 4); ev('wall', i, d); } else p.vx = p.st === 'down' ? p.vx * -0.4 : 0; }
    if (p.y <= 0 && p.vy <= 0 && p.st !== 'sup') { const v = p.vy; p.y = 0; p.vy = 0;
      if (p.st === 'dive') { p.st = 'land'; p.t = 0; p.vx *= 0.32; p.cb = 0; sqBoom(s, p, C, ev); ev('miss', i); } else if (p.st === 'jump' || p.st === 'back' || p.st === 'dive0') { p.st = 'idle'; p.t = 0; p.j = 0; p.bd = 0; p.vx *= 0.4; if (v < -1) ev('land', i); } else if (p.st === 'hurt') { p.st = 'idle'; p.t = 0; p.j = 0; p.bd = 0; p.iv = C.mode === 'vs' ? 16 : 40; ev('land', i); } else if (p.st === 'down' && v < -4) { p.vy = -v * 0.35; p.y = 0.001; ev('thud', i); } }
  }
  function sqBoom(s, p, C, ev) { const b = sqU(C, p.i, 'boom'); if (b) { ev('boom', p.i, p.x); sqShock(s, p.i, p.x, 1.1 + 0.3 * b, 9 * b, C, ev, 'boom'); } }
  const sqRise = (p, C, hp, y) => { p.st = y ? 'jump' : 'idle'; p.t = 0; p.hp = hp; p.iv = 80; p.dn = 0; p.rv = 0; p.by = -1; p.y = y || 0; p.vy = 0; p.vx = 0; p.j = 0; p.bd = 0; p.hk = 0; p.q = ''; };
  function sqDown(s, i, C, ev) { // 倒下：队友站旁边就救起来；时间到用掉全队一颗心
    const p = s.p[i]; if (s.ov) return; if (C.mode === 'vs') { if (--p.dn <= 0) { if (p.lf > 0) { p.x = (sqR(s) - 0.5) * 9; sqRise(p, C, sqMx(C, i), 6); ev('back2', i); } else { p.st = 'out'; ev('out', i); } } return; }
    if (p.t < 30) return; let n = 0, w = -1; for (const o of s.p) if (o !== p && sqUpOk(o) && o.st !== 'hurt' && Math.abs(o.x - p.x) < 1.15 && o.y < 1.2) { n += 1 + sqU(C, o.i, 'aid'); w = o.i; }
    if (n) { p.rv += n; p.by = w; if (p.rv >= SQ.REV) { const k = sqU(C, w, 'aid') ? 0.8 : 0.5; s.p[w].sv++; sqRise(p, C, Math.round(sqMx(C, i) * k)); ev('save', i, w); return; } } else if (p.rv > 0) p.rv = Math.max(0, p.rv - 0.5);
    if (p.dn > 0 && --p.dn <= 0 && s.he > 0) { s.he--; sqRise(p, C, Math.round(sqMx(C, i) * 0.7), 6); ev('heart', i, s.he); }
  }
  // ── 敌人 ──
  function sqSpawn(s, k, C, ev, x) { const K = SQ_MK[k], n = C.ch.length, hp = Math.round(K.hp * (C.hk || 1) * (K.boss ? 0.4 + 0.6 * n : 1.25)), side = s.sw++ % 2 ? 1 : -1, top = K.boss || sqR(s) < 0.35; const m = { id: ++s.id, k, x: x != null ? x : top ? (sqR(s) - 0.5) * 2 * (SQ.X - 1.4) : side * (SQ.X + 0.9), y: top || x != null ? 7 : 0, px: 0, py: 0, vx: 0, vy: 0, f: -side, st: 'in', t: 0, hp, mx: hp, hk: 0, tg: -1, w: 4 + Math.floor(sqR(s) * 24), po: 0, fz: 0, fl: 0, fu: 420, a: '', ax: 0, an: 0, by: -1 }; m.px = m.x; m.py = m.y; s.m.push(m); ev('spawn', m.id, K.boss ? 1 : 0); }
  function sqTarget(s, m) { let b = null, d = 1e9; for (const p of s.p) if (sqUpOk(p)) { const e = Math.abs(p.x - m.x) + (p.i === m.tg ? -0.8 : 0); if (e < d) { d = e; b = p; } } m.tg = b ? b.i : -1; return b; }
  function sqBlast(s, x, r, dm, C, ev, by) { ev('blast', 0, x, r); for (const p of s.p) if (Math.abs(p.x - x) < r && p.y < 2) sqHurt(s, p.i, dm, p.x >= x ? 1 : -1, 7, 8, C, ev, -1, 'blast'); for (const m of s.m) if (m.st !== 'ko' && m.k !== 'bomb' && Math.abs(m.x - x) < r + 0.2 && m.y < 2.2) sqMob(s, m, 42, m.x >= x ? 1 : -1, 8, 8, C, ev, by, 'blast'); }
  function sqFoe(s, m, C, ev) { // 一个敌人走一格
    s.ro = m.id; s.rc = 0; const K = SQ_MK[m.k], D = 1 / 60; m.px = m.x; m.py = m.y; if (m.fl > 0) m.fl--; if (m.fz > 0) { m.fz--; return; } m.t++; if (m.w > 0) m.w--; const p = m.tg >= 0 && sqUpOk(s.p[m.tg]) && (s.k + m.id) % 30 ? s.p[m.tg] : sqTarget(s, m), dx = p ? p.x - m.x : 0, ad = Math.abs(dx), to = dx >= 0 ? 1 : -1, fst = K.boss && m.hp < m.mx * 0.4 ? 0.74 : 1, wu = Math.round(K.wu * fst * (C.wk || 1));
    const near = (r, h, dm, kx, ky, kind) => { for (const q of s.p) if (Math.abs(q.x - m.x) < r + 0.3 && q.y < h && q.y + sqTall(q) > m.y) sqHurt(s, q.i, dm, q.x >= m.x ? 1 : -1, kx, ky, C, ev, -1, kind || 'mob'); };
    const go = (st) => { m.st = st; m.t = 0; }, rest = w => { go('rc'); m.vx = 0; m.w = Math.round((w + sqR(s) * 60) * (C.wk || 1)); };
    if (m.k === 'bomb' && m.st !== 'ko' && m.st !== 'in') { if (--m.fu <= 0) { m.st = 'ko'; m.t = 99; sqBlast(s, m.x, 1.75, K.dm, C, ev, m.by); ev('mko', m.id, 0, m.by); if (m.by >= 0) s.p[m.by].kd++; return; } if (m.fu === 45) ev('fuse', m.id); }
    if (m.st === 'ko') { m.vy -= 24 * D; if (m.y <= 0 && m.vy < 0) { m.vy = m.vy < -4 ? -m.vy * 0.35 : 0; m.y = 0; m.vx *= 0.8; } m.x += m.vx * D; m.y += m.vy * D; return; }
    if (m.st === 'in') { if (m.y > 0) { m.vy -= 30 * D; } else { m.vx = (m.x > 0 ? -1 : 1) * Math.max(2, K.sp * 1.3); if (Math.abs(m.x) < SQ.X - 0.5) go('walk'); } }
    else if (m.st === 'hurt') m.vy -= 27 * D;
    else if (m.st === 'diz') { m.vx *= 0.8; if (m.y > 0) m.vy -= 30 * D; if (m.t > 100) { rest(10); ev('wakeb', m.id); } }
    else if (m.st === 'rc') { m.vx *= 0.8; if (m.t > K.rc) go('walk'); }
    else if (m.st === 'walk') {
      if (!p) { m.vx = 0; } else { m.f = to; let busy = 0; for (const q of s.m) if (q.st === 'wu' || q.st === 'atk') busy++; const can = m.w <= 0 && (K.boss || busy < 2 + Math.ceil(C.ch.length * 0.7) + (C.lv > 4 ? 1 : 0) + (C.lv > 8 ? 1 : 0));
        if (K.boss) { m.vx = ad > 1.6 ? to * K.sp : 0; if (can) { let q = K.boss[Math.floor(sqR(s) * K.boss.length)]; if (q === m.a) q = K.boss[(K.boss.indexOf(q) + 1) % K.boss.length]; if (q === 'call' && s.m.length > 4) q = 'chg'; m.a = q; m.an = 0; go('wu'); m.vx = 0; ev('bwu', m.id, q); } }
        else if (m.k === 'slip') { m.vx = ad < 2.7 && Math.abs(m.x) < SQ.X - 0.6 ? -to * K.sp : ad > 5 ? to * K.sp : 0; if (can && ad < 6.5) { go('wu'); m.vx = 0; ev('wu', m.id); } }
        else if (m.k === 'jump') { m.vx = ad > 2 ? to * K.sp : 0; if (can && ad < 4.4) { go('wu'); m.vx = 0; ev('wu', m.id); } }
        else if (m.k === 'bomb') { m.vx = ad > 0.5 ? to * K.sp : 0; if (ad < 0.9 && m.fu > 46) m.fu = 46; }
        else { const r = m.k === 'tank' ? 1.55 : m.k === 'lid' ? 3.2 : 1.2; m.vx = ad > r * 0.8 ? to * K.sp : 0; if (can && ad < r) { go('wu'); m.vx = 0; ev('wu', m.id); } } } }
    else if (m.st === 'wu') { m.vx = 0; if (m.t >= wu) { m.hk = 0; go('atk'); m.an = 0; ev('atk', m.id);
        if (m.k === 'thug' && p && p.y > 0.7) { m.vy = 7.5; m.y = 0.001; } // 你在上面：他跳起来往上打
        if (m.k === 'jump') { m.vy = 10.5; m.y = 0.001; m.vx = Math.max(-6.4, Math.min(6.4, dx / 0.66)); } else if (m.k === 'slip') s.pr.push({ k: 'mslip', b: -1, x: m.x + m.f * 0.5, y: 0.95, vx: m.f * 6.4, vy: 0, t: 0, h: [], dm: K.dm });
        else if (m.k === 'tank') { ev('mslam', m.id, m.x, 2); near(2, 0.55, K.dm, 7, 7.5); near(0.7, 2.7, K.dm * 0.8, 7, 7.5); } else if (K.boss && m.a === 'slam') { m.vy = 13.5; m.y = 0.001; m.vx = Math.max(-8, Math.min(8, dx / 0.84)); } else if (K.boss && m.a === 'rain') { for (let j = 0; j < 4 + C.ch.length; j++) { const q = s.p[j % s.p.length]; s.pr.push({ k: 'mrain', b: -1, x: Math.max(-SQ.X, Math.min(SQ.X, j < s.p.length ? q.x : (sqR(s) - 0.5) * 2 * SQ.X)), y: 9 + j * 1.5, vx: 0, vy: 0, t: 0, h: [], dm: K.dm * 0.75 }); } } else if (K.boss && m.a === 'call') { const L = C.lv > 8 ? ['lid', 'jump', 'bomb'] : ['thug', 'bomb', 'jump']; for (let j = 0; j < 1 + Math.ceil(C.ch.length / 2); j++) s.sp.push(L[Math.floor(sqR(s) * 3)]); } } }
    else if (m.st === 'atk') {
      if (K.boss) { if (m.a === 'slam') { m.vy -= 32 * D; near(K.w * (m.vy > 0 ? 0.7 : 1), m.y + K.h + (m.vy > 0 ? 0.5 : 0), K.dm, 7, 7); if (m.y <= 0 && m.t > 5) { m.y = 0; m.vx = m.vy = 0; ev('mslam', m.id, m.x, 2.2); near(2, 0.6, K.dm, 7, 7.5); for (const d of [-1, 1]) s.pr.push({ k: 'mwave', b: -1, x: m.x + d * 1.4, y: 0, vx: d * 7, vy: 0, t: 0, h: [], dm: K.dm * 0.75 }); rest(44); } }
        else if (m.a === 'chg') { m.vx = m.f * 9.6; near(K.w, 1.95, K.dm, 9, 7.5); if (m.f > 0 ? m.x >= SQ.X - 0.7 : m.x <= -SQ.X + 0.7) { m.vx = 0; m.st = 'diz'; m.t = 0; m.po = 0; ev('diz', m.id); ev('mslam', m.id, m.x, 0.8); } }
        else if (m.a === 'spin') { m.vx = to * 2.6; near(K.w + 0.55, m.y + K.h + 0.9, K.dm * 0.85, 8, 8, 'spin'); if (m.t > 34) rest(46); }
        else if (m.a === 'thr') { if (m.t % 24 === 1 && m.an < 4) { m.an++; m.f = to; s.pr.push({ k: 'mwok', b: -1, x: m.x + m.f * 0.8, y: m.an % 2 ? 0.35 : 1.55, vx: m.f * 7.2, vy: 0, t: 0, h: [], dm: K.dm * 0.7 }); ev('mthr', m.id); } if (m.an >= 4 && m.t > 90) rest(50); } else if (m.t > 20) rest(60); }
      else if (m.k === 'thug') { m.vx = m.t < 12 ? m.f * 5.4 : 0; if (m.y > 0) m.vy -= 32 * D; if (m.t < 14) near(0.62, m.y + 1.6, K.dm, 5.5, 5); if (m.t > 14 && m.y <= 0) rest(34); }
      else if (m.k === 'lid') { m.vx = m.f * 6.4; near(0.5, 1.4, K.dm, 6.5, 5.5); if (m.t > 30 || Math.abs(m.x) > SQ.X - 0.4) rest(60); }
      else if (m.k === 'jump') { m.vy -= 32 * D; if (m.vy < 1) near(0.42, m.y + 0.9, K.dm, 5.5, 5); if (m.y <= 0 && m.t > 5) { m.y = 0; m.vy = 0; ev('mland', m.id); rest(40); } } else if (m.t > 8) rest(m.k === 'slip' ? 90 : 70);
    }
    m.x += m.vx * D; m.y += m.vy * D; if (m.st !== 'in') { if (m.x > SQ.X) { m.x = SQ.X; if (m.st === 'hurt' && m.vx > 4) { m.vx *= -0.4; ev('mwall', m.id, 1); } } else if (m.x < -SQ.X) { m.x = -SQ.X; if (m.st === 'hurt' && m.vx < -4) { m.vx *= -0.4; ev('mwall', m.id, -1); } } }
    if (m.y <= 0 && m.vy <= 0) { const was = m.st; m.y = 0; if (was === 'in' && m.vy < -3) { go('walk'); ev(K.boss ? 'mslam' : 'mland', m.id, m.x, 1.2); } else if (was === 'hurt') { go('rc'); m.t = Math.max(0, K.rc - 12); m.w = Math.min(m.w, 8); } m.vy = 0; }
  }
  function sqWave(s, C, ev) { // 一波一波放人
    s.ro = 9999; s.rc = 0; if (s.ov) return; if (C.mode === 'vs') { if (s.k % 420 === 200 && s.it.length < 3) s.it.push({ k: ['chair', 'dur', 'teh', 'star', 'chair', 'dur'][Math.floor(sqR(s) * 6)], x: (sqR(s) - 0.5) * 9, y: 7, vy: 0, t: 0 }); return; }
    const W = C.W || (C.W = sqWaves(C)); let al = 0; for (const m of s.m) if (m.st !== 'ko') al++; const cap = Math.min(7, 3 + Math.ceil(C.ch.length * 0.8));
    if (s.sp.length) { if (--s.wt <= 0 && al < cap) { sqSpawn(s, s.sp.shift(), C, ev); s.wt = 8 + Math.floor(sqR(s) * 20); } return; }
    if (al > (s.wv >= 0 && s.wv + 1 < W.length && !SQ_MK[W[s.wv + 1][0]].boss ? 1 : 0)) return; if (s.wt > 0) { s.wt--; return; } if (s.wv + 1 < W.length) { s.wv++; s.sp = W[s.wv].slice(); s.wt = s.wv ? 50 : 1; ev('wave', s.wv); if (s.wv) s.it.push({ k: 'teh', x: (sqR(s) - 0.5) * 8, y: 7, vy: 0, t: 0 }); } else { s.ov = 1; s.ok = s.k; ev('win', 0); }
  }
  // 机关：只看第几格，不用存。回 [种类, 位置, 进度]
  const SQ_HZ = { T0: 420, T1: 560, T2: 330 };
  function sqHaz(C, k) { // 0 夜市油锅火（喷之前地上先红）  1 巴士顶：树枝要跳、路牌要蹲  2 双塔喷水：把人顶上天
    const L = [], v = C.ven || 0; if (C.lv < 2 && C.mode !== 'vs') return L; const q = k - SQ.INTRO - 120; if (q < 0) return L;
    if (v === 0) { for (const [j, x] of [[0, -3.7], [1, 3.7]]) { const t = (q + j * 210) % SQ_HZ.T0; if (t < 145) L.push({ k: 'fire', x, t, on: t >= 75 }); } }
    else if (v === 1) { const n = Math.floor(q / SQ_HZ.T1), t = q % SQ_HZ.T1, hi = (n * 7 + (C.sd % 5)) % 3 === 0 ? 1 : 0; if (t < 250) L.push({ k: hi ? 'sign' : 'bough', x: SQ.X + 4 - Math.max(0, t - 95) * 0.19, t, on: t > 95 }); }
    else for (const [j, x] of [[0, -3.6], [1, 0], [2, 3.6]]) { const t = (q + j * 110) % SQ_HZ.T2; if (t < 100) L.push({ k: 'jet', x, t, on: t >= 55 }); } return L;
  }
  function sqHazGo(s, C, ev) { if (s.ov) return; for (const h of sqHaz(C, s.k)) { if (!h.on) { if (h.t === 1 && h.k !== 'fire' && h.k !== 'jet') ev('warn', h.k === 'sign' ? 1 : 0); continue; } const w = h.k === 'fire' ? 0.55 : h.k === 'jet' ? 0.6 : 0.5; if (h.t === 75 && h.k === 'fire') ev('fire', 0, h.x); if (h.t === 55 && h.k === 'jet') ev('jet', 0, h.x);
      for (const p of s.p) { if (!sqUpOk(p) || Math.abs(p.x - h.x) > w + 0.25) continue; if (h.k === 'jet') { if (p.y < 2 && p.vy < 10 && p.st !== 'sup') { p.vy = 15.5; p.y = Math.max(p.y, 0.01); p.st = 'jump'; p.t = 0; p.j = 0; p.bd = 0; p.hk = 0; p.iv = Math.max(p.iv, 8); ev('jetup', p.i); } } else if (h.k === 'fire' ? p.y < 1.7 : h.k === 'bough' ? p.y < 0.8 : p.y + sqTall(p) > 1.2) sqHurt(s, p.i, 9, h.k === 'fire' ? (p.x >= h.x ? 1 : -1) : -1, 6, 6.5, C, ev, -1, h.k); }
      for (const m of s.m) { if (m.st === 'ko' || m.st === 'hurt' || m.st === 'in' || Math.abs(m.x - h.x) > w + 0.2) continue; const K = SQ_MK[m.k]; if (K.boss) continue; if (h.k === 'jet') { if (m.y < 0.5) { sqMob(s, m, 6, m.x >= h.x ? 1 : -1, 2.5, 12, C, ev, -1, 'jet'); } } else if (h.k !== 'bough' || m.y < 0.7) sqMob(s, m, 13, h.k === 'fire' ? (m.x >= h.x ? 1 : -1) : -1, 6, 6, C, ev, -1, h.k); } } }
  const SQ_BAD = { mslip: [0.22, 0.25, 0.3], mwok: [0.36, 0.3, 0.4], mwave: [0.45, 0, 0.75], mrain: [0.4, 0, 0.6] }; // 敌人丢的：一半宽、往下、往上
  function sqThings(s, C, ev) { // 飞来飞去的东西
    const D = 1 / 60, F = (q, w, h, dm, kx, ky, kind, all) => { const o = s.p[q.b]; let n = 0; for (const m of s.m) { const K = SQ_MK[m.k]; if (m.st === 'ko' || q.h.includes(m.id) || Math.abs(m.x - q.x) > w + K.w || m.y > q.y + h || m.y + K.h < q.y) continue; q.h.push(m.id); n += sqMob(s, m, dm, q.d || (q.vx ? (q.vx > 0 ? 1 : -1) : m.x >= o.x ? 1 : -1), kx, ky, C, ev, q.b, kind); if (!all) return n; } for (const e of s.p) { if (e.tm === o.tm || q.h.includes(-1 - e.i) || Math.abs(e.x - q.x) > w + 0.32 || e.y > q.y + h || e.y + sqTall(e) < q.y) continue; q.h.push(-1 - e.i); n += sqHurt(s, e.i, dm * 0.7, q.d || (q.vx ? (q.vx > 0 ? 1 : -1) : 1), kx, ky, C, ev, q.b, kind); if (!all) return n; } return n; };
    for (const q of s.pr) { q.t++; if (q.b >= 0) { const P = SF_CH[C.ch[q.b]].pow * (1 + 0.18 * sqU(C, q.b, 'pow'));
        if (q.k === 'wave') { q.x += q.d * 10.5 * D; F(q, 0.45, 0.85, 20 * P, 7, 7, 'sup', 1); if (q.t > 40) q.t = 999; } else if (q.k === 'twist') { q.x += q.d * 6.6 * D; F(q, 0.55, 3, 32 * P, 4, 11, 'sup', 1); if (q.t > 100) q.t = 999; } else if (q.k === 'slipr') { q.y -= 13.5 * D; if (F(q, 0.4, 0.5, 17 * P, 4, 7, 'sup')) q.t = 999; else if (q.y <= 0) { ev('splat', q.b, q.x); q.t = 999; } } else { q.vy -= 14 * D; q.x += q.vx * D; q.y += q.vy * D; if (F(q, 0.4, 0.4, 27 * P, 8, 7, 'dur', 1) || q.y <= 0) { ev('splat', q.b, q.x); q.t = 999; } } }
      else { if (q.k === 'mrain') { if (q.t > 34) q.y -= 12 * D; } else { q.x += q.vx * D; } const B = SQ_BAD[q.k]; for (const p of s.p) if (q.t < 900 && Math.abs(p.x - q.x) < B[0] + 0.28 && p.y < q.y + B[2] && p.y + sqTall(p) > q.y - B[1]) { if ((q.k === 'mslip' || q.k === 'mwok') && (p.st === 'dash' || p.st === 'dive') && p.iv <= 0) { ev('clang', p.i, q.x, q.y); q.t = 999; break; } if (sqHurt(s, p.i, q.dm, q.vx ? (q.vx > 0 ? 1 : -1) : p.x >= q.x ? 1 : -1, 5.5, 5.5, C, ev, -1, q.k)) { q.t = 999; break; } } if (q.k === 'mrain' && q.y <= 0 && q.t < 900) { ev('splat', -1, q.x); q.t = 999; } if (q.t < 900 && q.t > 420) q.t = 999; } }
    if (s.pr.length) s.pr = s.pr.filter(q => q.t < 900 && Math.abs(q.x) < SQ.X + 1.4);
    for (const q of s.it) { q.t++; if (q.y > 0 || q.vy > 0) { q.vy = Math.max(-9, q.vy - 20 * D); q.y += q.vy * D; if (q.y <= 0) { q.y = 0; q.vy = 0; } } if (q.t > 20) for (const p of s.p) if (sqUpOk(p) && p.st !== 'hurt' && Math.abs(p.x - q.x) < 0.62 && Math.abs(p.y - q.y) < 1.3) { if (q.k === 'teh') { if (p.hp >= sqMx(C, p.i) && C.mode !== 'vs') continue; p.hp = Math.min(sqMx(C, p.i), p.hp + 32); } else if (q.k === 'star') p.mt = 100; else { p.wp = q.k === 'chair' ? 1 : 2; p.wn = q.k === 'chair' ? 5 : 3; } q.t = 9999; ev('pick', p.i, q.k); break; } }
    if (s.it.length) s.it = s.it.filter(q => q.t < 1100);
  }
  function sqTouch(p, x, y, w, h, r) { const b = sqBig(p), dv = p.st === 'dive', cx = p.x + p.f * (dv ? 0.36 : 0.46) * b, cy = p.y + (dv ? 0.34 : 0.62) * b, R = (dv ? 0.52 : 0.5) * b + r, dx = Math.max(0, Math.abs(cx - x) - w), dy = cy < y ? y - cy : cy > y + h ? cy - y - h : 0; return dx * dx + dy * dy < R * R; }
  function sqClash(s, C, ev) { // 玩家打中谁
    for (const p of s.p) { const k = sqAtk(p); if (!k || p.fz > 0) continue; const c = SF_CH[C.ch[p.i]], dv = k === 2, hi = dv ? Math.min(0.35, Math.max(0, p.y0 - p.y) * 0.11) : 0, ch = dv ? Math.min(6, p.cb) * 0.07 * (1 + sqU(C, p.i, 'chain')) : 0, pw = c.pow * (p.big > 0 ? (C.mode === 'vs' ? 1.2 : 1.45) : 1) * (1 + 0.18 * sqU(C, p.i, 'pow')) * (p.wp === 1 ? 1.6 : 1) * (dv ? 1 : 1 + 0.4 * sqU(C, p.i, 'iron')), dm = SF.DMG * (dv ? 1 + hi + ch : 0.8) * pw, ex = p.wp === 1 ? 0.3 : 0; let n = 0, blk = null;
      for (const m of s.m) { const K = SQ_MK[m.k]; if (m.st === 'ko' || p.hl.includes(m.id) || (m.st === 'hurt' && m.t < 6)) continue; if (!sqTouch(p, m.x, m.y, K.w, K.h, ex)) continue; p.hl.push(m.id); const dir = m.x === p.x ? p.f : m.x > p.x ? 1 : -1; if (!dv && m.k === 'lid' && m.f === -dir && m.st !== 'rc' && m.st !== 'hurt' && !sqU(C, p.i, 'iron') && !(p.big > 0)) { blk = m; continue; } n += sqMob(s, m, dm, dir, (dv ? 6 : 7.5) * (0.6 + 0.4 * c.pow), dv ? 6 : 5, C, ev, p.i, dv ? 'dive' : 'dash'); }
      for (const o of s.p) { if (o.tm === p.tm || p.hl.includes(-1 - o.i) || !sqOpen(o) || !sqTouch(p, o.x, o.y, 0.36 * sqBig(o), sqTall(o), ex)) continue; const l = sqAtk(o); if (l && sqTouch(o, p.x, p.y, 0.36 * sqBig(p), sqTall(p), 0) && sqOpen(p)) { const w = k !== l ? (k > l ? 1 : -1) : k === 2 && Math.abs(p.y - o.y) > 0.28 ? (p.y > o.y ? 1 : -1) : 0; if (w < 0) continue; if (!w) { const d = o.x >= p.x ? 1 : -1; for (const [q, e] of [[p, -d], [o, d]]) { q.st = 'jump'; q.t = 0; q.vx = e * 6.5; q.vy = 7; q.y = Math.max(q.y, 0.001); q.j = 0; q.bd = 0; q.hk = 1; q.fz = 4; } ev('clash', p.i, (p.x + o.x) / 2, (p.y + o.y) / 2 + 0.8); n = 0; blk = null; break; } } p.hl.push(-1 - o.i); n += sqHurt(s, o.i, dm, o.x === p.x ? p.f : o.x > p.x ? 1 : -1, dv ? 6.4 : 7, dv ? 6.4 : 5, C, ev, p.i, dv ? 'dive' : 'dash'); }
      if (n) { p.fz = dv ? 5 : 4; if (p.wp === 1 && --p.wn <= 0) { p.wp = 0; ev('brk', p.i); } if (dv) { p.cb++; if (p.cb > p.mc) p.mc = p.cb; p.hk = 1; p.st = 'jump'; p.t = 0; p.vx = -p.f * 1.6; p.vy = 9.2; p.y = Math.max(p.y, 0.001); p.j = 0; p.bd = 0; sqBoom(s, p, C, ev); if (p.cb > 1) ev('cb', p.i, p.cb); } }
      else if (blk) { ev('clang', p.i, (p.x + blk.x) / 2, 0.9); p.st = 'back'; p.t = 0; p.hk = 1; p.vx = (p.x >= blk.x ? 1 : -1) * 7; p.vy = 4; p.y = Math.max(p.y, 0.001); p.bd = 1; blk.fz = 4; } }
  }
  // 🤖 电脑队友 / 断线的人：也在公式里面。sk 0–1 = 多会玩
  function sqDiveAt(p, c, m, K, f) { let x = p.x, y = p.y; const w = K ? K.w : 0.36, h = K ? K.h : 1.5; for (let t = 0; t < 34; t += 2) { if (t > 4) { x += f * c.dx * c.ds / 30; y -= c.dy * c.ds / 30; } if (y <= 0) return 0; const mx = m.x + m.vx * t / 60 * 0.6, cy = y + 0.34; if (Math.abs(x + f * 0.36 - mx) < w + 0.42 && cy > m.y - 0.3 && cy < m.y + h + 0.45) return 1; } return 0; }
  function sqBrain(s, i, C) {
    s.ro = 1000 + i; s.rc = 0; const p = s.p[i], c = SF_CH[C.ch[i]], sk = C.sk && C.sk[i] != null ? C.sk[i] : 0.5; if (s.ov || s.k < SQ.INTRO || !sqUpOk(p) || s.k < p.bw) return ''; if (!(p.st === 'idle' || p.st === 'jump' || (p.st === 'back' && p.t > 6))) return ''; const say = (a, w) => { p.bw = s.k + Math.round((w == null ? 8 : w) * (2.9 - sk * 2.2)) + Math.floor(sqR(s) * 22 * (1 - sk)); return a; }, air = p.y > 0;
    for (const h of sqHaz(C, s.k)) { const d = h.x - p.x; if (h.k === 'sign' && h.on && d > 0 && d < 2.6 && !air && sqR(s) < 0.1 + sk * 0.5) return say('d', 20); if (h.k === 'bough' && h.on && d > 0 && d < 2.2 && !air && sqR(s) < 0.1 + sk * 0.5) return say('u', 10); if (h.k === 'fire' && Math.abs(d) < 0.9 && !air && sqR(s) < sk * 0.25) return say(d > 0 ? 'l' : 'r', 10); }
    const o = sqNear(s, p); let dn = null; for (const q of s.p) if (q.st === 'down' && q.tm === p.tm && C.mode !== 'vs' && (!dn || Math.abs(q.x - p.x) < Math.abs(dn.x - p.x))) dn = q; const od = o ? Math.abs(o.x - p.x) : 99;
    if (dn) { const d = dn.x - p.x; if (Math.abs(d) < 1) { if (!air && (od > 1.6 || sqR(s) < 0.55)) return say('', 12); } else if (!air && (od > 1.5 || sqR(s) < 0.4)) return say(d > 0 ? 'r' : 'l', 9); }
    for (const q of s.pr) if (q.b < 0 && (q.k === 'mrain' ? q.y < 4 && Math.abs(q.x - p.x) < 0.7 : Math.abs(q.x - p.x) < 1.9 && (p.x - q.x) * q.vx > 0) && !air && sqR(s) < sk * 0.35) return say(q.k === 'mrain' ? (sqR(s) < 0.5 ? 'l' : 'r') : 'u', 10);
    if (!o) return air ? '' : s.it.length && sqR(s) < 0.3 ? say(s.it[0].x > p.x + 0.5 ? 'r' : s.it[0].x < p.x - 0.5 ? 'l' : '', 12) : ''; const to = o.x >= p.x ? 'r' : 'l', bk = to === 'r' ? 'l' : 'r', f = o.x >= p.x ? 1 : -1, K = o.k ? SQ_MK[o.k] : null;
    if (p.mt >= 100 && (od < 4.5 || (K && K.boss)) && sqR(s) < 0.06 + sk * 0.2) return say('p', 20);
    if (!air) { let dg = 0; for (const m of s.m) if ((m.st === 'wu' && m.t > SQ_MK[m.k].wu - 16) || m.st === 'atk' || (m.k === 'bomb' && m.fu < 40)) if (Math.abs(m.x - p.x) < (SQ_MK[m.k].boss ? 3.2 : m.k === 'jump' ? 2.4 : 1.9)) dg = 1; if (dg && sqR(s) < sk * 0.4) return say(sqR(s) < 0.6 ? 'u' : bk, 8);
      const r = sqR(s); if (od < 2.1 && o.y < 0.8 && r < 0.34 && !(o.k === 'lid' && o.st !== 'rc')) return say(to, 10); if (od > 4.4 && r < 0.6) return say(to, 8); if (r < 0.8) return say('u', 9); return say('', 6); }
    if (p.y > 0.9 && sqR(s) < (1 - sk) * 0.035) return say(sqR(s) < 0.75 ? to : bk, 6); if (s.k % 3 === 0 && p.y > 0.9 && sqDiveAt(p, c, o, K, f) && sqR(s) < 0.35 + sk * 0.6) return say(to, 4); if (p.vy < 1 && p.j < 1 + sqU(C, i, 'jump') && sqR(s) < 0.03 + sk * 0.05) return say('u', 6); if (p.vy < -7 && p.y > 1 && od > 2 && sqR(s) < 0.08) return say(to, 5); return '';
  }
  function sqStep(s, A, C, ev) { // 走一格。A[i] = 第 i 个人这一格按了什么；A[n] = 队长写的（a2 = 第 2 个人给电脑，h2 = 还给他）
    s.k++; const n = s.p.length, E = A[n]; if (E) for (const e of E) { const p = s.p[+e.slice(1)]; if (p && p.ai !== 2) { const v = e[0] === 'a' ? 1 : 0; if (p.ai !== v) { p.ai = v; p.no = 0; ev('ai', p.i, v); } } }
    for (let i = 0; i < n; i++) { const p = s.p[i]; if (p.qt > 0 && --p.qt <= 0) p.q = ''; const L = A[i]; if (L && p.ai !== 2) { if (p.ai) { p.ai = 0; ev('ai', i, 0); } p.no = 0; } else if (!p.ai && ++p.no > 1800 && !s.ov) { p.ai = 1; ev('ai', i, 1); } // 30 秒完全没碰：电脑先帮他
      if (L && s.k > SQ.INTRO - 20 && !p.ai) for (const a of L) if (a !== 'm') { p.q = a; p.qt = 12; } if (p.ai && s.k > SQ.INTRO) { const a = sqBrain(s, i, C); if (a) { p.q = a; p.qt = 6; } } if (p.q && s.k > SQ.INTRO - 14 && !p.fz && sqDo(s, i, p.q, C, ev)) { p.q = ''; p.qt = 0; } }
    for (let i = 0; i < n; i++) sqPlayer(s, i, C, ev); for (const m of s.m) sqFoe(s, m, C, ev); sqClash(s, C, ev);
    for (let a = 0; a < s.m.length; a++) for (let b = a + 1; b < s.m.length; b++) { const p = s.m[a], q = s.m[b]; if (p.y > 0.3 || q.y > 0.3 || p.st === 'ko' || q.st === 'ko') continue; const d = q.x - p.x, w = (SQ_MK[p.k].w + SQ_MK[q.k].w) * 0.95; if (Math.abs(d) < w) { const u = (w - Math.abs(d)) * 0.05 * (d < 0 || (d === 0 && p.id % 2) ? -1 : 1); if (Math.abs(p.x - u) < SQ.X) p.x -= u; if (Math.abs(q.x + u) < SQ.X) q.x += u; } } // 敌人不要全部叠在一起
    sqThings(s, C, ev); if (s.k > SQ.INTRO) { sqHazGo(s, C, ev); sqWave(s, C, ev); } if (s.m.length) s.m = s.m.filter(m => m.st !== 'ko' || m.t < 70);
    if (!s.ov) { if (C.mode === 'vs') { const L = {}; let c = 0; for (const p of s.p) if (p.st !== 'out') { if (!L[p.tm]) { L[p.tm] = 1; c++; } } const end = s.k >= SQ.INTRO + SQ.VS * 60; if (c <= 1 || end) { const z = {}; for (const p of s.p) z[p.tm] = (z[p.tm] || 0) + p.lf * 1000 + Math.max(0, p.hp); let b = -1, m = -1; for (const p of s.p) if (z[p.tm] > m) { m = z[p.tm]; b = p.tm; } s.ov = 10 + b; s.ok = s.k; ev('end', 0); } }
      else if (!s.p.some(sqUpOk)) { if (++s.nf > 60) { s.nf = 0; if (s.he > 0) { s.he--; for (const p of s.p) sqRise(p, C, Math.round(sqMx(C, p.i) * 0.7), 6); ev('heart', -1, s.he); } else { s.ov = 2; s.ok = s.k; ev('lose', 0); } } } else s.nf = 0;
      if (C.mode !== 'vs' && s.k > SQ.INTRO + 18000) for (const m of s.m) if (s.k % 60 === 0 && m.st !== 'ko') sqMob(s, m, m.mx * 0.05, 1, 0, 0, C, ev, -1, 'old'); } // 打了 5 分钟还没完：敌人自己慢慢累倒，不会卡住
    return s;
  }
  const sqTb = tm => { const c = {}; tm.forEach(t => (c[t] = (c[t] || 0) + 1)); const v = Object.values(c), a = v.reduce((x, y) => x + y, 0) / v.length, o = {}; for (const t in c) o[t] = Math.pow(c[t] / a, 0.7); return o; }; // 两队人数不一样：人少那队比较耐打
  const sqCfg = o => { const lv = o.lv || 1, n = o.ch.length, e = Math.max(0, lv - 12), d = [0.72, 1, 1.28][o.diff == null ? 1 : o.diff] * (1 - 0.13 * Math.min(5, o.ez || 0)); // ez = 这一关输过几次：每输一次敌人弱一点，不会永远卡在同一关
    return { mode: o.mode || 'co', lv, ch: o.ch, up: o.up || [], ai: o.ai || [], tm: o.mode === 'vs' ? o.tm || o.ch.map((_, i) => i) : o.ch.map(() => 0), tb: o.mode === 'vs' && o.tm ? sqTb(o.tm) : null, sd: o.sd, he: o.he == null && n === 1 ? SQ.HEART + 1 : o.he, sk: o.sk, ven: o.ven == null ? sqVen(lv) : o.ven, hk: (1 + 0.1 * Math.min(12, lv) + 0.16 * e) * (1 + 0.05 * (n - 1)) * (0.5 + 0.5 * d), dk: (0.85 + 0.09 * Math.min(12, lv) + 0.08 * e) * d, wk: 1 - Math.min(0.3, 0.02 * lv) }; };
  // ── 时间线：n 个人 + 队长那条；可以倒回去重算 ──
  function sqNet(C) {
    const n = C.ch.length, N = { C, n, s: sqNew(C), in: [], at: [], ring: [], big: [], ev: [], rb: 0 }; for (let i = 0; i <= n; i++) { N.in.push([]); N.at.push({}); } let cur = 0; const ev = (t, i, a, b, c) => N.ev.push({ k: cur, t, i, a, b, c }), A = [];
    N.step = () => { const k = N.s.k; if (k % 4 === 0) N.ring[(k >> 2) % 64] = sqCopy(N.s); if (k % 600 === 0 && !N.big[k / 600]) N.big[k / 600] = sqCopy(N.s); cur = k + 1; for (let i = 0; i <= n; i++) A[i] = N.at[i][cur] || null; sqStep(N.s, A, C, ev); if (N.ev.length > 900) N.ev.splice(0, 400); };
    N.back = (k, to) => { // 第 k 格起重新算，算到第 to 格
      k = Math.max(1, k); N.rb++; let b = null; for (let q = (k - 1) >> 2; q >= 0 && q > ((N.s.k >> 2) - 64); q--) { const r = N.ring[q % 64]; if (r && r.k === q * 4) { b = r; break; } } if (!b) for (let q = Math.floor((k - 1) / 600); q >= 0; q--) if (N.big[q]) { b = N.big[q]; break; } N.s = b ? sqCopy(b) : sqNew(C); N.big.length = Math.min(N.big.length, Math.floor((k - 1) / 600) + 1); let e = N.ev.length; while (e > 0 && N.ev[e - 1].k > N.s.k) e--; N.ev.length = e; while (N.s.k < to) N.step(); };
    N.put = (i, k, a) => { N.in[i].push([k, a]); (N.at[i][k] || (N.at[i][k] = [])).push(a); };
    N.idx = i => { const M = (N.at[i] = {}); for (const [k, a] of N.in[i]) (M[k] || (M[k] = [])).push(a); };
    N.add = (i, from, L, min) => { const I = N.in[i]; if (from > I.length) return false; let lo = 1e9; for (let j = I.length - from; j < L.length; j++) { const k = Math.max(L[j][0], min || 0, I.length ? I[I.length - 1][0] : 0); N.put(i, k, L[j][1]); if (k < lo) lo = k; } if (lo <= N.s.k) N.back(lo, N.s.k); return true; }; // 新的按键。min = 太晚到的改成这一格（只有队长会用）
    N.fix = Q => { let lo = 1e9, ok = true; Q.forEach(([from, L], i) => { const I = N.in[i]; if (!I) return; if (from > I.length) { ok = false; return; } let ch = 0; L.forEach((e, j) => { const q = I[from + j]; if (!q) { I.push([e[0], e[1]]); lo = Math.min(lo, e[0]); ch = 1; } else if (q[0] !== e[0] || q[1] !== e[1]) { lo = Math.min(lo, e[0], q[0]); I[from + j] = [e[0], e[1]]; ch = 1; } }); if (ch) N.idx(i); }); if (lo <= N.s.k) N.back(lo, N.s.k); return ok; }; // 队长送来的最后名单：不一样就照他的
    N.full = (I, to) => { N.in = I.map(L => L.map(e => [e[0], e[1]])); while (N.in.length <= n) N.in.push([]); N.in.forEach((_, i) => N.idx(i)); N.ring = []; N.big = []; N.ev = []; N.s = sqNew(C); while (N.s.k < to) N.step(); };
    N.sum = k => { let r = null; if (k === N.s.k) r = N.s; else { const q = N.ring[(k >> 2) % 64]; if (q && q.k === k) r = q; } if (!r) return null; let h = r.he * 7919 + r.id; for (const p of r.p) h = (Math.imul(h, 31) + Math.round(p.hp * 10) * 7 + Math.round(p.x * 100)) | 0; for (const m of r.m) h = (Math.imul(h, 31) + Math.round(m.hp * 10) * 5 + Math.round(m.x * 100)) | 0; return h; };
    return N;
  }
  // 一台手机：me = 我是第几个（-1 = 旁边看）
  function sqLink(C, me) {
    const N = sqNet(C), T = 0.06, L = { N, me, cap: false, off: null, rtt: 0, rs: [], acc: 0, pz: {}, pr: {}, hs: -1e9, at: C.ch.map(() => -1e9), late: 0, bad: 0 };
    L.press = a => { const I = N.in[me], k = Math.max(N.s.k + 1, I.length ? I[I.length - 1][0] : 0); N.put(me, k, a); return k; };
    L.tick = (now, dt) => { let sp = 1, n = 0; if (!L.cap && L.off != null) { const d = N.s.k - (L.off + now * T); if (d < -150) { n = Math.min(40, Math.floor(-d)); sp = 0; } else sp = Math.abs(d) > 20 ? (d > 0 ? 0.25 : 2.2) : 1 - Math.max(-0.1, Math.min(0.1, d * 0.014)); } L.acc += Math.min(dt, 120) * T * sp; const q = Math.floor(L.acc); L.acc -= q; n += q; for (let i = 0; i < n; i++) N.step(); return n; };
    L.pack = now => { const I = N.in[me], s = Math.max(0, I.length - 14); return { n: N.s.k, s, a: I.slice(s), z: Math.round(now) }; };
    L.got = (i, m, now) => { L.at[i] = now; if (m.z) { L.pz[i] = m.z; L.pr[i] = now; } const I = N.in[i], min = L.cap ? N.s.k - SQ.W : 0; if (L.cap) for (let j = I.length - m.s; j >= 0 && j < m.a.length; j++) if (m.a[j][0] < min) L.late++; return N.add(i, m.s, m.a, min); }; // 一个人的按键
    L.cpack = now => { const k = Math.max(0, N.s.k - 8 & ~3), y = {}; for (const i in L.pz) y[i] = [L.pz[i], Math.round(now - L.pr[i])]; return { n: N.s.k, hk: k, h: N.sum(k), y, L: N.in.map(I => { let s = I.length; while (s > 0 && I.length - s < 16 && I[s - 1][0] > N.s.k - 260) s--; return [s, I.slice(s)]; }) }; };
    L.cgot = (m, now) => { // 队长送来的
      L.hs = now; const y = m.y && me >= 0 && m.y[me]; if (y) { const r = now - y[0] - y[1]; if (r >= 0 && r < 4000) { L.rs.push(r); if (L.rs.length > 10) L.rs.shift(); const q = L.rs.slice().sort((a, b) => a - b); L.rtt = q[Math.floor(q.length * 0.4)]; } } const e = m.n + L.rtt * 0.5 * T - now * T; L.off = L.off == null || Math.abs(e - L.off) > 40 ? e : L.off + (e - L.off) * 0.1;
      const ok = N.fix(m.L); if (ok && m.h != null && m.hk <= N.s.k) { const h = N.sum(m.hk); if (h != null && h !== m.h) { if (++L.bad > 12) { L.bad = 0; return false; } } else if (h != null) L.bad = 0; } return ok; };
    return L;
  }
  /* SQ-SIM 结束 */
