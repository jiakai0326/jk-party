  // ═════════ 📡 有人断线 / 锁屏：不要全部人一直等（2026-12-24）═════════
  // 以前：轮到的人不在，回合制的游戏就停在那里，只能房主结束。现在：不见 AWAY_S 秒，裁判（房主）先帮他玩 / 跳过，他回来就接着玩（位置、手牌都还在）。
  // 房主自己不见了：HOST_S 秒后换下一个在线的人当房主；原本的房主回来、回到大厅时自动还给他。
  // 每个游戏一条：AWAY[game](st, off) 改 st.g，没事做就 return false。off(id) = 这个真人不见很久了。判定都用游戏自己原本的函数，不另外写一套规则。
  const AWAY_S = 15, HOST_S = 12;
  const awSeen = {}, awOn = {}; let awAt = 0, awBack = 0, awTxt = '', awC = null;
  const awIds = g => { const l = (g && (g.ids || g.seats || g.order || g.p || g.inRound)) || []; return g && g.banker && !l.includes(g.banker) ? [...l, g.banker] : l; }; // Ban Luck 的庄家不在 g.ids 里面：漏了他，他断线大家就一直等
  // 锁屏 / 切去别的 app：手机的线还连着（要等几十秒才真的断），所以以前大家一直等他。现在手机自己先讲一声「我的画面关了」（跟着在线名单走，hid），
  // 别人就从那一刻开始算他不在；只是看一下讯息几秒就回来的人，时间还没到，什么都不会发生，回来就从零再算。
  const awHid = {}, awGv = {}; // awGv：那个人的网页有多新（名单上的 gv，没有 = 旧版）。游戏加了旧版不懂的地图 / 规则，开局前先看（谁是假鸽 pigOld）
  function awMeta() { const m = micMeta(); return document.hidden ? { ...m, hid: 1 } : m; }
  const awNt = {}; // 谁的手机看得懂搬家夜班（旧版不会讲）
  function awPres(ps) { for (const k in ps) { const v = Math.min(...ps[k].map(x => (x && x.gv) || 1)); if (v > 0 && v < 99) awGv[k] = v; } for (const k in awNt) delete awNt[k]; for (const k in ps) if (ps[k].some(x => x && x.nt)) awNt[k] = 1; for (const k in awHid) if (!ps[k] || !ps[k].some(x => x && x.hid)) delete awHid[k]; for (const k in ps) if (k !== me.id && ps[k].some(x => x && x.hid) && ps[k].every(x => !x || x.hid) && !awHid[k]) awHid[k] = Date.now(); } // 同一个人开两页：有一页还开着就算在
  const awLive = id => online.has(id) && !awHid[id];
  document.addEventListener('visibilitychange', () => { if (chan && code) { try { chan.track(awMeta()); } catch {} } });
  const awGone = id => (isBot(id) || id === me.id || awLive(id) || !awSeen[id] ? 0 : (Date.now() - awSeen[id]) / 1000); // 不见几秒了
  const awNext = (ids, i, off) => { for (let k = 1; k <= ids.length; k++) { const j = (i + k) % ids.length; if (!off(ids[j])) return j; } return -1; };
  const awHere = (ids, off) => ids.filter(id => !off(id));
  function awVotes(g, ids, off) { const h = awHere(ids, off); return h.length > 0 && h.length < ids.length && h.every(id => g.votes[id] != null); } // 在的人都投了
  const awDone = (ids, off, has, min = 1) => { const h = ids.filter(id => !isBot(id)), a = h.filter(id => !off(id)); return a.length > 0 && a.length < h.length && a.every(has) && ids.filter(has).length >= min; }; // 在的人都交了（投了），只差不在的人 = 可以往下走，跟房主按「不等了」一样
  const AWAY_DUE_CO = {};
  const AWAY = {
    street: sfAway, // g_street.js：没选派别帮他选；打到一半不见，电脑接手
    maid(st, off) { const g = st.g, c = g.ids[g.turn]; if (g.ph !== 'play' || !off(c)) return false; return maidDraw(st, c, Math.floor(Math.random() * g.hands[maidFrom(g)].length)); },
    gomoku(st, off) { const g = st.g; if (g.ph !== 'play' || !off(g.p[g.turn])) return false; goPut(st, goBot(g.b, g.turn)); },
    c4(st, off) { const g = st.g; if (g.ph !== 'play' || !off(g.p[g.turn])) return false; c4Put(st, c4Drop(g.b, c4Bot(g.b, g.turn))); },
    memory(st, off) { const g = st.g, j = awNext(g.ids, g.turn, off); if (g.ph !== 'play' || !off(g.ids[g.turn]) || g.open.length === 2 || j < 0) return false; g.open = []; g.turn = j; },
    numbomb(st, off) { const g = st.g; if (g.ph !== 'play' || !off(g.ids[g.turn])) return false; nbGuess(st, g.lo + Math.floor(Math.random() * (g.hi - g.lo + 1))); },
    cross(st, off) { const g = st.g, n = g.ids.length, j = awNext(g.ids, g.turn % n, off); if (g.ph !== 'clue' || !off(g.ids[g.turn % n]) || j < 0) return false; g.turn += (j - (g.turn % n) + n) % n; },
    dixit(st, off) {
      const g = st.g, t = g.ids[g.teller], oth = g.ids.filter(id => id !== t);
      if (g.ph === 'tell') { const j = awNext(g.ids, g.teller, off); if (!off(t) || j < 0) return false; g.teller = j; g.sub = {}; return; }
      if (g.ph === 'pick') { const l = oth.filter(id => off(id) && !g.sub[id]); if (!l.length) return false; l.forEach(id => (g.sub[id] = kt.pick(g.hands[id]))); if (g.ids.every(id => g.sub[id])) { g.order = shuffle(Object.keys(g.sub)); g.ph = 'vote'; } return; }
      if (g.ph === 'vote') { const l = oth.filter(id => off(id) && !g.votes[id]); if (!l.length) return false; l.forEach(id => (g.votes[id] = kt.pick(g.order.filter(x => x !== id)))); if (oth.every(id => g.votes[id])) dxScore(g); return; }
      return false;
    },
    wolf(st, off) {
      if (w3Due(st.g)) return w3Time(st); // 太久没有动（g_three1.js）
      const g = st.g, live = g.ids.filter(id => g.alive[id]), of = r => live.find(id => g.roles[id] === r);
      if (g.ph === 'n_w') { const ws = live.filter(id => g.roles[id] === 'w'), l = ws.filter(id => off(id) && !g.wv[id]); if (!l.length) return false; const lead = ws.find(id => g.wv[id]); if (!lead && ws.some(id => !off(id))) return false; const v = lead ? g.wv[lead] : kt.pick(live.filter(id => g.roles[id] !== 'w')); l.forEach(id => (g.wv[id] = v)); if (ws.every(id => g.wv[id])) { g.victim = kt.pick(kt.tally(g.wv).top); wwStep(st, 'n_s'); } return; }
      if (g.ph === 'n_s' || g.ph === 'n_s2') { if (!off(of('s') || g.ids.find(id => g.roles[id] === 's'))) return false; wwStep(st, 'n_h'); return; }
      if (g.ph === 'n_h') { if (!off(of('h'))) return false; wwDawn(st); return; }
      if (g.ph === 'vote' && awVotes(g, live, off)) { wwTally(st); return; }
      return false;
    },
    cham(st, off) {
      const g = st.g;
      if (g.ph === 'clue') { const h = awHere(g.ids, off); if (h.length === g.ids.length || !h.length || !h.every(id => g.clues[id])) return false; g.ids.forEach(id => { if (!g.clues[id]) g.clues[id] = '（断线）'; }); g.ph = 'vote'; g.vat = rNow(); return; }
      if (g.ph === 'vote' && awVotes(g, g.ids, off)) { chamTally(st); return; }
      if (g.ph === 'guess' && off(g.cham)) { chamEnd(st, 't'); return; }
      return false;
    },
    just(st, off) {
      const g = st.g, n = g.ids.length, gu = g.ids[g.gi % n];
      if (g.ph === 'clue') {
        if (off(gu)) { const j = awNext(g.ids, g.gi % n, off); if (j < 0) return false; g.gi += (j - (g.gi % n) + n) % n; g.clues = {}; g.deck[g.card] = kt.pick(KT_WORDS()); return; } // 换人猜：他刚才看过词，所以换一张
        const w = g.ids.filter(id => id !== gu), h = awHere(w, off); if (h.length === w.length || !h.length || !h.every(id => g.clues[id])) return false; justReveal(g); return;
      }
      if (g.ph === 'guess' && off(gu)) { g.guess = null; g.ok = null; justScore(g); return; }
      return false;
    },
    insider(st, off) {
      const g = st.g; if (g.ph === 'ask' && rNow() > g.end + 2500) { g.ph = 'over'; g.res = 'fail'; stampRes(st, {}); return; }
      if ((g.ph === 'ask' || g.ph === 'look') && off(g.master)) { const x = awHere(g.ids, off).find(id => id !== g.ins); if (!x) return false; g.master = x; return; }
      if (g.ph === 'vote' && awVotes(g, g.ids, off)) { insTally(st); return; } return false;
    },
    spyf(st, off) { const g = st.g; if (g.ph === 'vote' && awVotes(g, g.ids, off)) { spyfTally(st); return; } if (g.ph === 'guess' && off(g.spy)) { spyfEnd(st, 'crew'); return; } return false; },
    wave(st, off) {
      const g = st.g; if (g.ph === 'clue') { const j = awNext(g.humans, g.humans.indexOf(g.giver), off); if (!off(g.giver) || j < 0) return false; g.giver = g.humans[j]; g.at = rNow(); return; }
      if (g.ph !== 'guess') return false; const w = g.ids.filter(id => id !== g.giver && !isBot(id)), h = awHere(w, off); if (h.length === w.length || !h.length || !h.every(id => g.lock[id])) return false; return wvReveal(st);
    },
    banluck(st, off) {
      const g = st.g;
      if (g.ph === 'players') { const l = g.ids.filter(id => off(id) && !g.done[id]); if (!l.length) return false; l.forEach(id => { while (!BL.canStand(g.hands[id]) && g.hands[id].length < 5) g.hands[id].push(g.deck.shift()); g.done[id] = true; }); if (g.ids.every(id => g.done[id])) g.ph = 'banker'; return; }
      if (g.ph === 'banker' && off(g.banker)) { const h = g.hands[g.banker]; while (!BL.canStand(h) && h.length < 5) h.push(g.deck.shift()); g.ids.forEach(id => blOpen(st, id)); blDone(st); return; }
      return false;
    },
    mind(st, off) { // 不在的人手上那张刚好是下一张，才帮他出（不会害大家扣命）
      const g = st.g; if (g.ph !== 'play') return false; if (g.vote && awHere(mindVoters(g), off).every(id => g.vote.ok[id])) return mindStar(st);
      const all = g.ids.filter(id => g.hands[id].length).sort((a, b) => (g.hands[a][0] - g.hands[b][0]) * (g.down ? -1 : 1)); return all.length && off(all[0]) ? mindPlay(st, all[0], g.hands[all[0]][0], g.level) : false;
    },
    avalon(st, off) {
      const g = st.g, l = g.order.filter(off); if (!l.length) return false;
      if (g.ph === 'team') { const j = awNext(g.order, g.leader, off); if (!off(g.order[g.leader]) || j < 0) return false; g.leader = j; g.team = []; }
      else if (g.ph === 'vote') { const w = l.filter(id => g.votes[id] == null); if (!w.length) return false; w.forEach(id => (g.votes[id] = true)); }
      else if (g.ph === 'quest') { const w = l.filter(id => g.team.includes(id) && g.qcards[id] == null); if (!w.length) return false; w.forEach(id => (g.qcards[id] = true)); }
      else if (g.ph === 'assassin' && l.some(id => g.roles[id] === 'assassin')) avShoot(g, kt.pick(g.order.filter(id => AV.ROLE[g.roles[id]].good)));
      else return false;
      avResolve(st); avAward(st);
    },
    blind(st, off) { const g = st.g; if (g.ph !== 'ready') return false; const r = bdRoles(g, g.cur); if (!off(Object.keys(r).find(id => r[id] === 'm')) || !awHere(g.ids, off).length) return false; bdNextTurn(st); },
    defuse(st, off) {
      const g = st.g; if (g.ph !== 'run') return false; if (rNow() - g.st0 > g.tl * 1000 + 2500) { g.ph = 'boom'; g.boom = 't'; return; } // 换了房主：旧的计时没人管了
      const h = awHere(g.ids, off); if (h.length < 2 || h.length === g.ids.length) return false;
      if (off(g.def)) { const all = g.ids; g.ids = h; dfLevel(g); g.ids = all; all.forEach(id => { if (!h.includes(id)) g.man[id] = []; }); return; }
      const l = g.ids.filter(id => off(id) && (g.man[id] || []).length), to = h.filter(id => id !== g.def); if (!l.length) return false; l.forEach(id => { g.man[id].forEach((m, i) => { const x = g.man[to[i % to.length]]; if (!x.includes(m)) x.push(m); }); g.man[id] = []; }); // 说明书给还在的人看
    },
    // 动作类：只有自己的手机会讲「我死了」，不在的人就永远不会死 → 算他出局
    tetris(st, off) { const g = st.g, l = g.ph === 'play' && g.ids.length > 1 ? g.ids.filter(id => off(id) && !(g.dead || {})[id]) : []; if (!l.length || l.length === g.ids.length) return false; l.forEach(id => ttOut(st, id, 0)); },
    slope(st, off) { const g = st.g, l = g.ph === 'play' ? g.ids.filter(id => off(id) && (g.res || {})[id] == null) : []; if (!l.length) return false; l.forEach(id => slOut(st, id, Math.max(0, Math.round((sl && sl.others[id] && sl.others[id].z) || 0)))); },
    brawl(st, off) { const g = st.g, l = g.ph === 'play' && g.ids.length > 1 ? g.ids.filter(id => off(id) && g.lives[id] > 0) : []; if (!l.length) return false; l.forEach(id => (g.lives[id] = 0)); brEnd(st); },
    cam(st, off) { const g = st.g, l = g.ph === 'play' ? g.ids.filter(id => off(id) && !(g.dead || {})[id]) : []; if (!l.length) return false; g.dead = g.dead || {}; l.forEach(id => (g.dead[id] = Object.keys(g.dead).length + 1)); camEnd(st); },
    snipe(st, off) { const g = st.g, l = g.ph === 'play' ? g.ids.filter(id => off(id) && !(g.dead || {})[id]) : []; if (!l.length || l.length === g.ids.length) return false; g.kn = { ...(g.kn || {}) }; g.pl = g.pl || {}; for (const id of l) { const n = g.ids.filter(x => !(g.dead || {})[x]).length; g.dead = { ...(g.dead || {}), [id]: { by: null, n } }; g.pl[id] = (g.pl[id] || 0) + n; delete g.kn[id]; } zjWipe(g); zjRoundEnd(st); }, // 走掉的人这一局算倒下（以前站着当靶，对狙要等满每一局，他还会赢）；回来下一局照样有份
  };
  // ── 大家都要答 / 投的，和轮流的（以前要等房主按「不等了 / 跳过」）
  Object.assign(AWAY, {
    same(st, off) { const g = st.g; return g.ph === 'ask' && awDone(g.ids, off, id => g.ans[id] != null) ? smShow(st) : false; },
    likely(st, off) { const g = st.g; if (g.ph !== 'ask' || !awDone(g.ids, off, id => g.votes[id])) return false; likeShow(g); },
    wyr(st, off) { const g = st.g; if (g.ph !== 'ask' || !awDone(g.ids, off, id => g.votes[id])) return false; wyrShow(g); },
    quip(st, off) {
      const g = st.g;
      if (g.ph === 'write' && awDone(g.ids, off, id => g.ans[id], 2)) { g.ph = 'vote'; g.order = shuffle(Object.keys(g.ans)); return; }
      if (g.ph === 'vote' && awDone(g.ids, off, id => g.votes[id])) { quipShow(g); return; }
      return false;
    },
    quiz(st, off) { const g = st.g; if (g.ph !== 'ask' || !awDone(g.ids, off, id => g.ans[id])) return false; quizBots(g, true); quizShow(g); },
    fib(st, off) {
      const g = st.g;
      if (g.ph === 'lie' && awDone(g.ids, off, id => g.lies[id])) { fibPick(g); return; }
      if (g.ph === 'pick' && awDone(g.ids, off, id => g.picks[id])) { fibShow(g); return; }
      return false;
    },
    gartic(st, off) { const g = st.g; if (g.ph !== 'play' || !awDone(g.ids, off, id => g.sub[id])) return false; g.ids.forEach((id, i) => { const ci = (i - g.step + g.n * 10) % g.n; if (!g.chains[ci][g.step]) g.chains[ci][g.step] = { by: id, v: g.step % 2 ? '' : '（没写）' }; }); garNext(g); },
    rps(st, off) { const g = st.g; if (g.ph !== 'pick' || !awDone(g.ids, off, id => g.picks[id])) return false; g.ids.forEach(id => { if (!g.picks[id]) g.picks[id] = kt.pick(['r', 'p', 's']); }); rpsShow(g); }, // 帮他随便出一个
    split(st, off) { const g = st.g, ids = g.ph === 'pick' ? g.pairs.flat() : []; const h = ids.filter(id => !isBot(id)); if (!awDone(ids, off, id => g.pick[id]) && !(h.length && h.every(off)) /* 这一轮要选的真人全部走掉了 */) return false; spFill(g); },
    truth2(st, off) {
      const g = st.g;
      if (g.ph === 'write' && awDone(g.ids, off, id => g.st[id], 2)) { g.ph = 'vote'; g.order = shuffle(g.ids.filter(id => g.st[id])); g.oi = 0; g.votes = {}; return; } // 没写的人不用公开，回来还可以猜
      if (g.ph === 'vote' && awDone(g.ids.filter(id => id !== g.order[g.oi]), off, id => g.votes[id] != null)) { t2Show(g); return; }
      return false;
    },
    guessnum(st, off) { const g = st.g; if (g.ph !== 'ask' || !awDone(g.ids, off, id => g.ans[id] != null)) return false; gnShow(g); },
    mini(st, off) { const g = st.g; return g.ph === 'play' && awDone(g.ids, off, id => g.res[id] != null) ? miniScore(st, true) : false; },
    spy(st, off) { const g = st.g; if (g.ph === 'talk') { const L = tkSpk(g), i = g.sp || 0; if (!L[i] || !off(L[i])) return false; tkSpkGo(g, i + 1); return; } /* 轮到的人不在：跳过他 */ return g.ph === 'vote' && awDone(g.ids.filter(id => g.alive[id]), off, id => g.votes[id]) ? spyTally(st) : false; },
    ndg(st, off) { // 不在的人：帮他开牌 / 帮他出拳
      const g = st.g, r = g.rps; if (g.phase === 'rps' && r) { const id = [r.a, r.b].find(x => off(x) && r.p[x] == null); return id ? ndgRps(st, id, Math.floor(Math.random() * 3)) : false; }
      if (g.phase !== 'deal') return false; const l = g.inRound.filter(id => off(id) && !(g.open || {})[id]); if (!l.length) return false; for (const id of l) if (g.phase === 'deal') ndgOpen(st, id);
    },
    liar(st, off) { const g = st.g; return g.ph === 'bid' && off(g.ids[g.turn]) ? lrBot(st, g.ids[g.turn]) : false; },
    uno(st, off) { const g = st.g, c = g.seats[g.turn]; return g.ph === 'play' && off(c) ? (g.drew === c ? unPass(st, c) : unTake(st, c)) : false; }, // 走掉的人：帮他摸一张就过，不用每一轮等 25 秒
    chairs(st, off) { const g = st.g; return g.ph === 'grab' && g.alive.every(off) ? chSeat(st, kt.pick(g.alive.filter(id => !g.seats.includes(id)))) : false; }, // 剩下的人全部走掉了：帮他们坐，不然音乐一直重来
    balloon(st, off) { const g = st.g, c = g.ids[g.turn]; return g.ph === 'play' && off(c) ? blPump(st, c, 1) : false; }, // 走掉的人：帮他打一下 / 丢一次，不用每一轮等 15 秒
    ladder(st, off) { const g = st.g, c = g.ids[g.turn]; return g.ph === 'play' && off(c) ? ldRoll(st, c) : false; },
    emoji(st, off) { const g = st.g; if (g.ph !== 'ask' || !awDone(g.ids, off, id => g.ok[id])) return false; emoShow(g); }, // 在的人都答对了：不用等满 25 秒
    angpao(st, off) { const g = st.g; if (g.ph !== 'open' || !awDone(g.ids, off, id => g.got[id] != null)) return false; apRest(g); },
    big2(st, off) { const g = st.g; return g.ph === 'play' && off(g.seats[g.turn]) ? b2Bot(st, g.seats[g.turn]) : false; },
    code(st, off) { // 队长不在：队里还有两个人在就换队长，不然跳过这回合；猜的人全部不在也跳过
      const g = st.g, t = g.turn, c = g.cap[t], m = g.ids.filter(id => g.team[id] === t && id !== c), h = m.filter(id => !off(id));
      if (g.ph === 'clue' && off(c)) { const n = h.length > 1 && h.find(id => !isBot(id)); if (n) { g.cap[t] = n; g.at = rNow(); } else cdPass(st); return; }
      if (g.ph === 'guess' && m.length && !h.length) { cdPass(st); return; }
      return false;
    },
    draw(st, off) { const g = st.g; if (!off(dgDrawer(g))) return false; if (g.ph === 'draw') return dg && dg.game === st.gid && dg.full && !dg.strokes.some(Boolean) ? dgEnd(st) : false; return g.ph === 'pick' ? dgNext(st) : false; }, // 轮到他画，他不在：换下一个人画；选了词就不见、画还是空的：直接公布，不要对着白纸等
    charades(st, off) { // 轮到他上场，他不在：排到最后；后面没有人了就结算
      const g = st.g; if (g.ph !== 'ready' || !off(g.ids[g.ti])) return false;
      if (g.ids.slice(g.ti + 1).some(id => !off(id))) { g.ids.push(g.ids.splice(g.ti, 1)[0]); return; }
      g.ph = 'over'; award(st, g.ids.slice().sort((a, b) => (g.n[b] || 0) - (g.n[a] || 0)));
    },
    tod(st, off) { const g = st.g; if (g.ph !== 'choose' || !off(g.who)) return false; const l = g.ids.filter(id => !off(id)); if (!l.length) return false; g.who = kt.pick(l); g.cnt[g.who] = (g.cnt[g.who] || 0) + 1; }, // 转到不在的人：换一个在的
    count(st, off) { const g = st.g, l = awHere(g.ids, off); if (g.ph !== 'play' || l.length !== 1 || g.last !== l[0]) return false; g.last = null; }, // 只剩一个人：让他可以连续数
    imp(st, off) { // 船员不在：他的任务每 10 秒帮他做一个（不然任务永远做不完，船员赢不了）；开会时在的人都投了就算票
      if (st.g.ph === 'meet') return awVotes(st.g, st.g.ids.filter(x => imAlive(st.g, x)), off) ? imTally(st) : false;
      const g = st.g, un = id => g.tasks[id].find(t => !(g.done[id] || {})[t]), id = g.ph === 'play' && rNow() - (g.awT || 0) > 10000 && g.ids.find(x => off(x) && !g.imp.includes(x) && un(x) != null); if (!id) return false;
      g.awT = rNow(); g.done[id] = { ...(g.done[id] || {}), [un(id)]: 1 }; imCheck(st);
    },
    whoami(st, off) { const g = st.g; if (g.ph !== 'play' || !awDone(g.ids, off, id => g.got[id])) return false; whoEnd(st); }, // 在的人都猜到了就结束
    escape(st, off) { // 操作的人 / 有线索的人不在：线索重新发给在的人（跟按「线索重新发」一样）
      const g = st.g; if (g.v === 2) { const h = g.eyes.filter(id => !off(id)); return g.ph === 'run' && h.length && h.length < g.eyes.length ? erPeople(erW(g), g, h) : false; } /* 主题密室：他的东西放回原处、隐形字分给别人 */ if (g.ph !== 'run' || !g.ids.some(off) || !awHere(g.ids, off).length) return false; g.dn++; ezDeal(st, g); ezBump(g, 2, '有人断线，线索重新发了，看一下自己的', null);
    },
  });
  // ── 合作通关：有人不在 → 记在 g.off，各个游戏照着少一个人玩（他的东西分给别人 / 房主帮他按）；他回来（连线 2 秒内有消息）就拿掉
  const AWAY_FAST = { crew: 6, chain: 6, pair: 6, taxi: 6, mine: 6, rocket: 6, burger: 6, boat: 6, tilt: 6, keepup: 6, snakec: 6, seq: 6, simon: 6, sum: 6, mix: 6, lock: 6, sort: 6, memo: 6, diff: 6, herd: 6 }; // 这几个是抢时间的：6 秒就不等（别的游戏 15 秒）
  function awCo(fix) {
    return (st, off) => {
      const g = st.g; if (g.ph !== 'run' && g.ph !== 'clear') return false;
      const hs = (g.humans || g.ids).filter(id => !isBot(id)), was = g.off || {}, cur = {}; hs.forEach(id => { if (was[id] ? awGone(id) > 2 : off(id)) cur[id] = 1; });
      const a = Object.keys(was).sort().join(), b = Object.keys(cur).sort().join(); if (a === b || hs.every(id => cur[id])) return false;
      g.off = cur; const here = hs.filter(id => !cur[id]); if (g.ph === 'run' && fix) fix(st, g, id => !!cur[id], here, id => !!was[id]);
    };
  }
  const awCoDue = g => (g.ph === 'run' || g.ph === 'clear') && !!g.off && Object.keys(g.off).some(id => awGone(id) <= 2);
  Object.assign(AWAY, {
    crew: awCo((st, g, gone, here, was) => cwAway(g, gone, here, was)), // 他的机关分给在的人，回来就还他（g_crew.js）
    chain: awCo((st, g, gone, here, was) => { // 他的符号、按钮、线索分给在的人；回来的人这一关先帮忙讲，下一关再拿
      let k = 0; for (const id of g.ids) { if (!gone(id) || was(id)) continue;
        g.own.forEach((o, i) => { if (o === id) { const to = here[k++ % here.length]; g.own[i] = to; if (!g.keys[to].includes(g.code[i])) g.keys[to].push(g.code[i]); } });
        (g.cl[id] || []).forEach(c => g.cl[here[k++ % here.length]].push(c)); g.cl[id] = []; g.keys[id] = []; } }),
    pair: awCo(null), // 不在的人那张：房主帮他按住（prTick）
    taxi: awCo((st, g, gone, here) => { if (gone(g.driver) || !here.includes(g.driver)) g.driver = here[0]; g.navs = here.filter(id => id !== g.driver); }), // 司机不在 → 换人开；看路的人不在 → 他看的那几种分给别人看
    mine: awCo((st, g, gone, here) => { if (gone(g.who) || !here.includes(g.who)) g.who = here[0]; g.navs = here.filter(id => id !== g.who); }),
    rocket: awCo((st, g) => { rkTell(g); }), // 不在的人不用在范围里；谁告诉谁重新排
    burger: awCo((st, g, gone, here) => { if (gone(g.ord.w)) g.ord.w = here[g.ord.n % here.length]; }), // 点菜员不在 → 单子给别人看；他的材料房主帮放（bgTick）
    boat: awCo((st, g, gone, here) => { if (!here.includes(g.look)) g.look = here[0]; const r = g.ids.filter(id => id !== g.look && !gone(id)); g.side = coSplit(g.side, r.length ? r : [g.look], 'L', 'R', 'B'); }), // 舵手不在 → 换人看河；左右两边重新平均
    tilt: awCo((st, g, gone, here) => { g.axis = coSplit(g.axis, here, 'x', 'y', 'xy'); }), // 两个方向都一定有人管
    keepup: awCo((st, g, gone, here, was) => { // 他的气球分给别人拍；回来就拿一个回去
      const on = g.ids.filter(id => !gone(id)), n = id => g.own.filter(o => o === id).length, by = d => on.slice().sort((a, b) => (n(a) - n(b)) * d)[0];
      g.own.forEach((o, i) => { if (gone(o)) g.own[i] = by(1); }); for (const id of here) if (was(id) && !n(id)) { const t = by(-1); if (n(t) > 1) g.own[g.own.lastIndexOf(t)] = id; } }),
    snakec: awCo((st, g, gone, here, was) => { coHand(g.dirs, gone, here, was); for (const id in g.dirs) if (gone(id)) delete g.dirs[id]; }), // 他的方向键分给别人
    seq: awCo(null), simon: awCo(null), // 他的数字 / 颜色：房主帮他按
    sum: awCo((st, g, gone, here, was) => { const l = g.humans.filter(id => gone(id) && !was(id)); if (l.length) { CZ.sum.round(g); czSay(g, `📡 ${esc(pname(l[0]))} 断线了，换一题`); } else here.forEach(id => { if (was(id) && !g.cards[id].length) g.cards[id] = CZ.sum.hand(g); }); }), // 答案可能要用他的牌 → 换一题；回来就发牌给他
    mix: awCo((st, g, gone, here, was) => { coHand(g.own, gone, here, was); if (gone(g.who)) g.who = czRot(g); }), // 画家不在 → 换画家；他的颜料分给别人
    lock: awCo((st, g, gone, here, was) => { if (gone(g.who)) { g.who = czRot(g); g.inp = []; } const t = here.filter(id => id !== g.who); coHand(g.clue, id => gone(id) || (t.length > 0 && id === g.who), t.length ? t : here, was); }), // 锁匠不在 → 换锁匠；线索分给别人念
    sort: awCo(null), // 他收什么直接写在他的按钮上
    memo: awCo((st, g, gone, here, was) => { // 只有他看过的格子没有人知道：还在看就换人看，已经盖掉就直接打开
      const l = g.cell.map((c, i) => i).filter(i => gone(g.seer[i]) && !g.open.includes(g.cell[i])); if (!l.length) return;
      if (rNow() < g.st0 - 2500) { l.forEach((i, k) => (g.seer[i] = here[k % here.length])); return; }
      czSay(g, `📡 ${esc(pname(g.seer[l[0]]))} 断线了，他看到的 ${l.length} 格直接打开`); l.forEach(i => { g.open.push(g.cell[i]); g.got++; }); if (g.got >= g.need) coClear(st, g, 'memo'); }),
    diff: awCo(null), herd: awCo(null), // 找不同：只剩一个人就快点提示；赶羊：他的狗收起来
  });
  for (const k in AWAY_FAST) AWAY_DUE_CO[k] = awCoDue;
  const AWAY_DUE = { wolf: g => w3Due(g), insider: g => g.ph === 'ask' && rNow() > g.end + 2500, defuse: g => g.ph === 'run' && rNow() - g.st0 > g.tl * 1000 + 2500 }; // 没有人断线也要看的
  function awNote(t) { // 一行小字，放在画面外面自己一层：不会让游戏重画
    if (t === awTxt) return; awTxt = t; let e = $('#awayN'); if (!e) { if (!t) return; e = document.createElement('div'); e.id = 'awayN'; e.setAttribute('role', 'status'); document.body.appendChild(e); } e.textContent = t; e.hidden = !t;
  }
  function awTick() {
    const now = Date.now(); if (!S || !code || OFF) { awNote(''); return; }
    if (awC !== code) { awC = code; awBack = 0; for (const k in awSeen) delete awSeen[k]; } // 换了房间：上一间多久没看到他不算，不然一进来他刚好闪一下就当作断线很久、马上换房主
    if (now - awAt > 4000 || !online.has(me.id)) for (const k in awSeen) awSeen[k] = now; awAt = now; if (!online.has(me.id)) { awNote(''); return; } // 我自己刚睡醒：或我自己没连上：别人的时间重新算，不可以一醒来就说大家都不见了
    for (const p of S.players) if (online.has(p.id)) awOn[p.id] = now;
    for (const p of S.players) if (!isBot(p.id) && (awLive(p.id) || !awSeen[p.id])) awSeen[p.id] = now;
    if (S.phase === 'play') for (const id of awIds(S.g)) if (!isBot(id) && !awSeen[id]) awSeen[id] = now; // 这局里已经不在名单上的人（被请出去、走掉了）：我重开过网页就没见过他，也要开始算，不然全部人一直等他
    const play = S.phase === 'play', hg = role === 'guest' && S.players.some(p => p.id === S.hostId) ? awGone(S.hostId) : 0;
    // 房主不见了：排第一个在线的人接手（他也没反应，6 秒后轮到下一个）。公开大厅自己有一套（10 秒）
    if (hg > 2 && !document.hidden && online.has(me.id)) {
      const q = S.players.filter(p => !isBot(p.id) && (p.id === me.id || awLive(p.id))).map(p => p.id), i = q.indexOf(me.id), left = Math.ceil(HOST_S - hg);
      awNote(left > 0 ? `📡 房主 ${pname(S.hostId)} 断线了，${code === HALL ? '等一下自动换人当房主' : `${left} 秒后换 ${pname(q[0])} 当房主`}` : '');
      if (code !== HALL && i >= 0 && hg >= HOST_S + i * 6) { const old = S.hostId; awSeen[old] = now; save(st => { if (st.hostId !== old) return false; st.hostId = me.id; st.hostReq = null; st.hostWas = { id: (st.hostWas && st.hostWas.by === old && st.hostWas.id) || old, by: me.id }; }).then(ok => { if (ok) { awSeen[old] = 1; fx.toast('房主断线了，先换你当房主'); } }); }
      return;
    }
    // 原本的房主回来了：在大厅才还（玩到一半换房主会卡一下）
    const w = S.hostWas; if (w && role === 'host') { if (w.by !== me.id || w.id === me.id) save(st => { delete st.hostWas; }); else if (!play && !S.rdy && awLive(w.id) && S.players.some(p => p.id === w.id)) { if (!awBack) awBack = now; else if (now - awBack > 3000) { awBack = 0; save(st => { if (st.phase === 'play' || !st.hostWas || st.hostId !== me.id) return false; st.hostId = st.hostWas.id; delete st.hostWas; }); } } else awBack = 0; }
    const f = play && AWAY[S.game], g = S.g; if (!f || !g || g.ph === 'over') { awNote(''); return; }
    const l = awIds(g).map(id => [id, awGone(id)]).filter(x => x[1] > 3).sort((a, b) => b[1] - a[1]);
    const lim = AWAY_FAST[S.game] || AWAY_S;
    if (!l.length) awNote(''); else { const [id, s] = l[0], left = Math.ceil(lim - s), n = pname(id) + (l.length > 1 ? ` 等 ${l.length} 个人` : ''); awNote(left > 0 ? `📡 ${n} 断线了，再等 ${left} 秒` : `📡 ${n} 断线中，先不等他`); }
    if (role !== 'host' || busy || now < awHold) return;
    const off = id => awGone(id) >= lim; if (!l.some(x => x[1] >= lim) && !(AWAY_DUE[S.game] && AWAY_DUE[S.game](g)) && !(AWAY_DUE_CO[S.game] && AWAY_DUE_CO[S.game](g))) return;
    const k = S.game, gid = S.gid; awHold = now + 1500; save(st => (st.phase === 'play' && st.game === k && st.gid === gid ? f(st, off) : false)).then(ok => { if (!ok) awHold = Date.now() + 2500; }).catch(e => { console.error(e); awHold = Date.now() + 8000; });
  }
  let awHold = 0; setInterval(() => { try { ckJump(); awTick(); } catch (e) { console.error(e); } }, 1000);
