// 📡 有人断线：轮到他的游戏不可以停住（先帮他玩 / 跳过，他回来照常）；房主走了也有人接。线上旧版会停住 = FAIL。
// node test/t_away.js [turn|ask|back|host]
const { boot, client, sleep, done } = require('./lib');
const only = process.argv[2], want = k => !only || only === k; let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(150); } return v; };
const id = c => c.ev(() => window.__party.me.id);
// 每个游戏：直接开一局，摆成「现在就等小明」。A = 小明，B = 还在的客人，H = 房主
const CASES = {
  maid: { n: 3, set: 'g.turn = g.ids.indexOf(A)', stuck: 'g.ph === "play" && g.ids[g.turn] === A' },
  gomoku: { n: 2, set: 'g.turn = g.p.indexOf(A)', stuck: 'g.ph === "play" && g.p[g.turn] === A' },
  c4: { n: 2, set: 'g.turn = g.p.indexOf(A)', stuck: 'g.ph === "play" && g.p[g.turn] === A' },
  memory: { n: 3, set: 'g.turn = g.ids.indexOf(A)', stuck: 'g.ph === "play" && g.ids[g.turn] === A' },
  numbomb: { n: 3, set: 'g.turn = g.ids.indexOf(A)', stuck: 'g.ph === "play" && g.ids[g.turn] === A' },
  cross: { n: 3, set: 'g.turn = g.ids.indexOf(A)', stuck: 'g.ph === "clue" && g.ids[g.turn % g.ids.length] === A' },
  dixit: { n: 3, set: 'g.teller = g.ids.indexOf(A)', stuck: 'g.ph === "tell" && g.ids[g.teller] === A' },
  wolf: { n: 3, bots: 2, set: 'const w = g.ids.find(i => g.roles[i] === "w"); const r = g.roles[A]; g.roles[A] = "w"; g.roles[w] = r; g.ph = "n_w"; g.wv = {}', stuck: 'g.ph === "n_w"' },
  cham: { n: 3, set: 'g.ph = "clue"; g.clues = { [H]: "x", [B]: "y" }', stuck: 'g.ph === "clue"' },
  just: { n: 3, set: 'g.gi = g.ids.indexOf(A)', stuck: 'g.ph === "clue" && g.ids[g.gi % g.ids.length] === A' },
  insider: { n: 3, set: 'g.ph = "vote"; g.votes = { [H]: A, [B]: A }', stuck: 'g.ph === "vote"' },
  spyf: { n: 3, set: 'g.ph = "vote"; g.spy = H; g.votes = { [H]: B, [B]: A }', stuck: 'g.ph === "vote"' },
  wave: { n: 3, set: 'g.giver = A; g.ph = "clue"', stuck: 'g.ph === "clue" && g.giver === A' },
  banluck: { n: 3, set: 'g.ph = "players"; g.opened = {}; g.done = { [B]: true }; g.banker = H; g.ids = [A, B]; g.hands[A] = g.deck.splice(0, 2)', stuck: 'g.ph === "players"' },
  mind: { n: 3, set: 'g.ph = "play"; g.vote = null; g.hands = { [H]: [90], [A]: [2], [B]: [80] }', stuck: 'g.hands[A] && g.hands[A].length && g.hands[A][0] === 2' },
  avalon: { n: 3, bots: 2, set: 'g.leader = g.order.indexOf(A); g.ph = "team"; g.team = []; g.votes = {}', stuck: 'g.ph === "team" && g.order[g.leader] === A' },
  blind: { n: 3, set: 'g.ph = "ready"; g.teams[g.cur] = [A, B, H]; g.turnN[g.cur] = 0', stuck: 'g.ph === "ready" && !(g.turnN[0] > 0)' },
  defuse: { n: 3, set: 'g.def = A', stuck: 'g.def === A' },
  tetris: { n: 2, set: '', stuck: 'g.ph === "play" && !(g.dead || {})[A]' },
  slope: { n: 3, set: '', stuck: '(g.res || {})[A] == null' },
  brawl: { n: 2, set: '', stuck: 'g.ph === "play" && g.lives[A] > 0' },
  cam: { n: 2, set: '', stuck: 'g.ph === "play" && !(g.dead || {})[A]' },
};
// 大家都要答 / 投的（A 没交，其他人都交了），和其他轮流的：以前要等房主按「不等了 / 跳过」
const ASK = {
  same: { n: 3, set: 'g.ans = { [H]: "x", [B]: "y" }', stuck: 'g.ph === "ask"' },
  likely: { n: 3, set: 'g.votes = { [H]: A, [B]: A }', stuck: 'g.ph === "ask"' },
  wyr: { n: 3, set: 'g.votes = { [H]: "a", [B]: "b" }', stuck: 'g.ph === "ask"' },
  quip: { n: 3, set: 'g.ans = { [H]: "x", [B]: "y" }', stuck: 'g.ph === "write"' },
  quip2: { game: 'quip', n: 3, set: 'g.ans = { [H]: "x", [A]: "z", [B]: "y" }; g.order = [H, A, B]; g.ph = "vote"; g.votes = { [H]: B, [B]: H }', stuck: 'g.ph === "vote"' },
  quiz: { n: 3, set: 'g.ans = { [H]: { i: 0, t: 1000 }, [B]: { i: 1, t: 2000 } }', stuck: 'g.ph === "ask"' },
  fib: { n: 3, set: 'g.lies = { [H]: "x", [B]: "y" }', stuck: 'g.ph === "lie"' },
  gartic: { n: 3, set: 'const s = id => { const ci = g.ids.indexOf(id); g.chains[ci][0] = { by: id, v: "x" }; g.sub[id] = 1; }; s(H); s(B)', stuck: 'g.ph === "play" && g.step === 0' },
  rps: { n: 3, set: 'g.picks = { [H]: "r", [B]: "p" }', stuck: 'g.ph === "pick"' },
  split: { n: 3, set: 'g.pairs = [[H, A]]; g.solo = B; g.pick = { [H]: "s" }', stuck: 'g.ph === "pick"' },
  truth2: { n: 3, set: 'g.st = { [H]: { s: ["1", "2", "3"], lie: 0 }, [B]: { s: ["1", "2", "3"], lie: 1 } }', stuck: 'g.ph === "write"' },
  guessnum: { n: 3, set: 'g.ans = { [H]: 5, [B]: 9 }', stuck: 'g.ph === "ask"' },
  mini: { n: 3, set: 'g.res = { [H]: 5, [B]: 9 }', stuck: 'g.ph === "play"' },
  spy: { n: 3, set: 'g.ph = "vote"; g.votes = { [H]: B, [B]: H }', stuck: 'g.ph === "vote"' },
  ndg: { n: 3, set: 'const x = window.__party.x; g.deck = x("NDG").newDeck(1); g.stage = 2; g.phase = "deal"; g.ids = undefined; for (const i of [H, A, B]) g.hands[i] = g.deck.splice(0, 3); g.open = { [H]: true, [B]: true }', stuck: 'g.phase === "deal"' },
  liar: { n: 3, set: 'g.turn = g.ids.indexOf(A)', stuck: 'g.ph === "bid" && g.ids[g.turn] === A' },
  big2: { n: 3, set: 'g.turn = g.seats.indexOf(A); g.first = false; g.last = null', stuck: 'g.ph === "play" && g.seats[g.turn] === A' },
  code: { n: 3, bots: 1, set: 'g.turn = g.team[A]; g.cap[g.turn] = A; g.ph = "clue"', stuck: 'g.ph === "clue" && g.cap[g.turn] === A' },
  draw: { n: 3, set: 'g.di = 0; g.order = [A, H, B]; g.ph = "pick"', stuck: 'g.ph === "pick" && g.order[g.di] === A' },
  charades: { n: 3, set: 'g.ids = [A, H, B]; g.ti = 0; g.ph = "ready"', stuck: 'g.ph === "ready" && g.ids[g.ti] === A' },
  tod: { n: 3, set: 'g.ph = "choose"; g.who = A', stuck: 'g.ph === "choose" && g.who === A' },
  count: { n: 2, set: 'g.ph = "play"; g.count = 1; g.last = H; g.hist = [{ k: 1, by: H }]', stuck: 'g.last === H' },
  whoami: { n: 3, set: 'g.got = { [H]: 1, [B]: 2 }', stuck: 'g.ph === "play"' },
  escape: { n: 3, opt: { mode: 'quick' }, set: 'g.ids = [H, A, B]; g.deal = { [H]: [], [A]: [0], [B]: [] }', stuck: 'g.ids.includes(A)' },
  escape2: { game: 'escape', n: 3, opt: { mode: 'theme', th: 'train' }, set: 'g.eyes = [H, A, B]; g.f.tl = 1; g.it.bk = A', stuck: 'g.eyes.includes(A) || g.it.bk === A' }, // 主题密室：钥匙在他手上，要回到柜子里
  imp: { n: 3, bots: 1, set: 'g.imp = [H]; g.ph = "play"; g.done = {}', stuck: '!Object.keys(g.done[A] || {}).length' },
};
Object.assign(CASES, ASK);
(async () => {
  await boot({ lat: 40 });
  const room = async () => { const h = await client('Jia'); h.page.on('pageerror', e => console.log('PAGEERROR', String(e.stack).split('\n').slice(0, 4).join(' | '))); const code = await h.ev(() => window.__party.state().code); const b = await client('小红', { room: code }), a = await client('小明', { room: code }); await until(async () => (await h.st()).players.length === 3, 8000); return { h, a, b, H: await id(h), A: await id(a), B: await id(b), code }; };
  const go = (r, k) => r.h.ev(([k, c, H, A, B]) => window.__party.save(st => {
    st.players = st.players.filter(p => !p.bot); const ids = c.n === 2 ? [A, H] : [H, A, B]; for (let i = 0; i < (c.bots || 0); i++) { const b = 'bot' + k + i; st.players.push({ id: b, name: '电脑 ' + i, chips: 100, bot: true }); ids.push(b); }
    st.game = c.game || k; st.phase = 'play'; st.gid = (st.gid || 0) + 1; if (c.opt) st.opts = { ...(st.opts || {}), [c.game || k]: c.opt }; st.g = window.__party.x('GAMES')[c.game || k].start(st, ids) || st.g; const g = st.g; new Function('g', 'H', 'A', 'B', c.set)(g, H, A, B);
  }), [k, CASES[k], r.H, r.A, r.B]);
  const stuck = (c, k, r) => c.ev(([s, k, H, A, B]) => { const st = window.__party.state(), g = st.g; return st.game === k ? !!new Function('g', 'H', 'A', 'B', 'return ' + s)(g, H, A, B) : false; }, [CASES[k].stuck, CASES[k].game || k, r.H, r.A, r.B]);
  const note = c => c.ev(() => { const e = document.getElementById('awayN'); return e && !e.hidden ? e.textContent : ''; });
  for (const grp of ['turn', 'ask']) if (want(grp)) {
    const r = await room(), keys = (process.env.KEYS || Object.keys(CASES).filter(k => !!ASK[k] === (grp === 'ask')).join(',')).split(',');
    await go(r, keys[0]); await r.a.page.close(); const t0 = Date.now(); await sleep(6000);
    say('6 s after he is gone: still waiting for him, with a line that says so', (await stuck(r.h, keys[0], r)) && /小明.*断线/.test(await note(r.b)), await note(r.b)); await r.b.shot('away_note');
    for (const k of keys) {
      if (k !== keys[0]) await go(r, k); if (!(await stuck(r.h, k, r).catch(e => String(e)))) { say(k + ': setup really waits for him', false, JSON.stringify(await r.h.ev(() => { const g = window.__party.state().g; return { ph: g.ph, turn: g.turn }; }))); continue; }
      const t = Date.now(); await until(async () => !(await stuck(r.h, k, r)), k === keys[0] ? 20000 : 26000 /* 测试机用软件画 3D，第一次会卡超过 4 秒，断线的 15 秒会重新算；好了就马上往下，不会每次都等 */); const ok = !(await stuck(r.h, k, r)); await sleep(150);
      say(`${k}: the game goes on without him`, ok, ((Date.now() - t) / 1000).toFixed(1) + ' s ' + (await r.b.ev(() => window.__party.state().g.ph)));
    }
    for (const c of [r.h, r.b]) await c.page.context().close();
  }
  if (want('back')) { // 只是断一下：没有人动他的回合；断久了再回来，还是照常轮到他
    const r = await room(), url = r.a.page.url(), turnA = c => c.ev(A => { const g = window.__party.state().g; return g.p[g.turn] === A; }, r.A), cnt = () => r.h.ev(() => window.__party.state().g.b.filter(v => v >= 0).length);
    await go(r, 'c4'); await r.a.page.goto('about:blank'); await sleep(7000); await r.a.page.goto(url); await until(async () => r.a.has('.stage'), 8000); await sleep(1500);
    say('away 7 s and back: nobody touched his turn, the line is gone', (await turnA(r.h)) && (await cnt()) === 0 && !(await note(r.h)), await note(r.h)); await sleep(9000); say('and his wait starts from zero again', (await turnA(r.h)) && (await cnt()) === 0);
    await r.a.page.goto('about:blank'); await until(async () => !(await turnA(r.h)), 25000); say('away for long: one move is made for him', (await cnt()) === 1);
    await r.a.page.goto(url); await until(async () => r.a.has('.stage'), 8000); await sleep(1500); await r.h.ev(() => window.__party.x('c4Drop') && window.__party.save(st => { const x = window.__party.x, g = st.g; x('c4Put')(st, x('c4Drop')(g.b, 0)); })); await sleep(5000); say('back again: he plays his own turn', (await turnA(r.a)) && (await cnt()) === 2);
    for (const c of [r.h, r.a, r.b]) await c.page.context().close();
  }
  if (want('host')) {
    const r = await room(); await go(r, 'gomoku'); await r.h.ev(() => 1); await r.h.page.close(); const t0 = Date.now();
    await until(async () => (await r.b.st()).hostId !== r.H, 30000); const st = await r.b.st(); say('host gone in a private room: a player takes over by himself', st.hostId !== r.H, ((Date.now() - t0) / 1000).toFixed(1) + ' s');
    await sleep(500); await r.a.ev(A => window.__party.save(st => { st.g.turn = 1 - st.g.p.indexOf(A); }), r.A); // 轮到不在的房主
    const T = await r.a.ev(() => window.__party.state().g.turn); await until(async () => (await r.a.ev(() => window.__party.state().g.turn)) !== T, 12000); say('and the old host\'s turn is played for him', (await r.a.ev(() => window.__party.state().g.turn)) !== T);
    for (const c of [r.a, r.b]) await c.page.context().close();
  }
  const e = await done([]); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e.filter(x => !/Failed to fetch|ERR_/.test(x))));
})().catch(e => { console.error(e); process.exit(1); });
