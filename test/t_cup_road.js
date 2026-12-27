// 🏆 比赛和分队整条路：几部手机跑整份真的 app，真的按按钮、看画面写什么（纯 node，不开浏览器：lib_room.js + lib_roomui.js）
// node test/t_cup_road.js [只跑名字有这几个字的]    WIN_SRC=旧的 src 文件夹：拿旧版来比（修好以前这里会红）
const { world } = require('./lib_room'), { ui, hook, see, has, tap, hide } = require('./lib_roomui'), only = process.argv[2] || ''; let bad = 0; const errs = [];
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t + (ok || x === undefined ? '' : '  → ' + (typeof x === 'string' ? x : JSON.stringify(x)))); };
const T = [], test = (n, f) => T.push([n, f]), NAME = ['阿一', '阿二', '阿三', '阿四', '阿五', '阿六', '阿七', '阿八', '阿九', '阿十', '十一', '十二'], cnt = (l, s) => l.filter(x => x.includes(s)).length;
process.on('unhandledRejection', e => errs.push(String(e && e.stack).slice(0, 300)));
const phone = async (W, id, k) => hook(await W.phone(id, ui(k)));
async function room(n, o = {}) { const W = world(o), L = []; for (let i = 0; i < n; i++) L.push(await phone(W, 'p' + 'abcdefghijkl'[i], { name: (o.name || NAME)[i], skew: (o.skew || [])[i] })); L[0].x('createRoom')(); await W.until(() => L[0].st()); await W.run(1500); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await W.run(600); } await W.run(4000); if (L.some(p => !p.st() || p.st().players.length !== n)) throw new Error('人没有到齐'); return [W, ...L]; }
// 这一刻刚好闪断：名单上不见，八秒内算「还在附近」
const pres = (W, p, on) => { p.cutOff = on ? 0 : 1; p.cut = on ? 0 : 1; for (const c of W.chans) if (c.name === 'room-' + W.code && !(c.p.cut)) c.hs.filter(h => h.type === 'presence').forEach(h => h.cb()); };

const flat = p => see(p).replace(/\s+/g, ' ');
const poolCup = async (W, a, o) => { await a.save(st => { st.game = 'pool8'; st.opts.pool8 = { mode: 'cup', ...o }; }); await W.run(700); };

test('转盘：没有游戏可以抽', async () => {
  const [W, a] = await room(1), G = a.api.GAMES; a.x('admin').feat = ['spy', 'wolf']; a.x('admin').order = null; a.x('admin').hidden = ['escape']; for (const k of Object.keys(G)) if (G[k].fresh === 3) G[k].fresh = 0;
  tap(a, '#rmSw'); await W.run(500); tap(a, '#spin'); await W.run(5000); say('讲一声，房间不会坏', !!G[W.db().game] && cnt(a.said, '没有游戏可以抽') === 1 && !W.err.length, [W.db().game, a.said, W.err.slice(0, 1)]);
});
test('转盘：抽的时候走开', async () => {
  const [W, a, b, c] = await room(3); tap(a, '#rmSw'); await W.run(300); tap(a, '#spin'); await W.run(800); b.lobby.leave(); await W.run(6000); say('走开的人留在首页，不会一直「载入中」', !b.st() && !see(b).includes('载入中'), see(b).slice(0, 80)); say('其他人停在同一个游戏', a.x('ui').gs === W.db().game && c.x('ui').gs === W.db().game, [a.x('ui').gs, c.x('ui').gs, W.db().game]);
  a.x('ui').gs = c.x('ui').gs = null; a.x('ui').pkOn = c.x('ui').pkOn = true; a.x('render')(true); c.x('render')(true); await W.run(300); a.save(st => { st.pick = { game: st.game, n: st.pick.n + 1 }; }); await W.run(6000); say('刚好抽到现在这个：一样转给大家看', a.x('ui').gs === W.db().game && c.x('ui').gs === W.db().game, [a.x('ui').gs, c.x('ui').gs, W.db().game]);
  a.x('ui').gs = null; a.x('ui').pkOn = true; a.x('render')(true); a.lobby.spin(); await W.run(700); a.lobby.start(); await W.run(1000); say('转到一半开始了：马上去玩', W.db().phase === 'play' && !has(a, '#allTiles') && !has(c, '#allTiles'), [W.db().phase, flat(c).slice(0, 80)]); await W.run(5000); say('玩到一半不会跳出游戏的卡', !a.x('ui').gs, a.x('ui').gs);
});
test('转盘：没网', async () => {
  const [W, a] = await room(2), e0 = errs.length; for (const k of [1, 2]) { if (k === 2) { a.lobby.spin(); await W.run(6000); } const g = W.db().game; a.x('ui').gs = null; a.said.length = 0; a.cut = 1; a.lobby.spin(); await W.run(12000); a.cut = 0; await W.run(6000);
    say(`第 ${k} 次：讲一声，回到原本的游戏，不会自己再转`, cnt(a.said, '没送到') === 1 && a.st().game === g && !a.x('ui').gs && errs.length === e0, [a.said, a.st().game, g, a.x('ui').gs, errs.slice(e0, e0 + 1)]); }
});
test('转盘：离线', async () => {
  const W = world({}), a = hook(await W.phone('pa', (k => ({ ...k, w(b, p) { k.w(b, p); b.__jkOff = '1'; } }))(ui({ name: '阿一' })))); a.x('openRoom')('ladder'); await W.run(4000); const miss = [];
  for (let i = 0; i < 12; i++) { a.lobby.spin(); await W.run(5000); if (!a.x('offOK')(a.st().game)) miss.push(a.st().game); } say('只抽到离线玩得到的', a.st().players.length === 3 && !miss.length, miss);
});
test('同名的两个人', async () => {
  const [W, a, b, c] = await room(4, { name: ['阿明', '阿明', '小美', '阿明 2'] }); say('大厅分得出谁是谁', ['阿明 3', '小美'].every(s => flat(c).includes(s)), flat(c).slice(0, 160)); say('房间里存的还是他自己的名字', W.db().players[1].name === '阿明');
  await a.save(st => { st.game = 'blast'; st.opts.blast = { teams: true }; }); await W.run(800); tap(a, '#start'); await W.run(1000); say('还没选队的名单分得出', flat(c).includes('还没选：阿明、阿明 3、小美'), flat(c).slice(-200)); tap(a, '[data-pt="0"]'); await W.run(500); tap(b, '[data-pt="1"]'); await W.run(1200); say('队伍照人分', W.db().pickTeam.pa === 0 && W.db().pickTeam.pb === 1);
  a.lobby.start(); await W.run(1500); const i = W.db().g.ids; say('开始以后队伍没有混', i.indexOf('pa') % 2 === 0 && i.indexOf('pb') % 2 === 1, i); await a.save(st => { a.x('awardTeam')(st, i.filter((_, k) => k % 2)); }); await W.run(1500); const N = W.db().night; say('分数记在对的人', N.pb === 2 && !N.pa, N); const s = W.stats(); say('战绩各记各的，用自己的名字', s.length === 4 && s.every(x => x.plays === 1) && !s.some(x => x.name === '阿明 3'), s);
});
test('同名：杯赛', async () => {
  const [W, a, b, c] = await room(3, { name: ['阿明', '阿明', '小美'] }); await poolCup(W, a, { fill: 0, fmt: 'ko' }); a.lobby.start(); await W.run(1500); const g = W.db().g; say('对阵表三个名字都不一样', new Set(Object.values(g.nm)).size === 3 && ['阿明 2', '小美'].every(s => flat(c).includes(s)), [g.nm, flat(c).slice(0, 200)]);
});
test('电脑的名字', async () => {
  const [W, a] = await room(1); for (let i = 0; i < 3; i++) { a.lobby.bot(); await W.run(500); } a.lobby.kick(a.st().players[1].id); await W.run(500); a.lobby.bot(); await W.run(500); const n = a.st().players.map(p => p.name); say('请走一个再加，不会有两个一样的', new Set(n).size === 4, n);
});
test('选队：手机时间不一样', async () => {
  const [W, a, b, c, d] = await room(4, { skew: [40000, 0, 0, -40000] }); a.lobby.pickGame('tug'); await W.run(800); tap(a, '#start'); await W.run(1000);
  for (const p of [a, b, c, d]) { tap(p, '[data-pt="0"]'); await W.run(900); } a.lobby.start(); await W.run(2000); const red = W.db().g.ids.filter((_, i) => i % 2 === 0).sort(); say('人太多：搬最后选的，先选的留下', red.join() === 'pa,pb', W.db().g.ids);
});
test('选队：同一秒按开始', async () => {
  const [W, a, b, c] = await room(3); a.lobby.pickGame('tug'); await W.run(800); tap(a, '#start'); await W.run(1000); tap(b, '[data-pt="0"]'); await W.run(800); tap(a, '#rdyGo'); await W.run(10); tap(b, '[data-pt="1"]'); await W.run(4000); const i = W.db().g.ids.indexOf('pb') % 2;
  say('真的撞在一起', W.db().phase === 'play'); say('换到，或讲一声来不及', i === 1 || cnt(b.said, '来不及换队') === 1, [i, b.said]); say('记的队伍跟玩的一样', W.db().pickTeam.pb === i, [W.db().pickTeam, i]);
});
test('对决：按下一场那一秒闪断', async () => {
  const [W, a, b, c] = await room(3); await a.save(st => { st.cup = { games: ['sumo', 'tetris', 'brawl'], i: 0, score: {}, done: false, fin: false, n0: 1 }; return a.x('cupBegin')(st); }); await W.run(1500); await a.save(st => { a.x('award')(st, ['pb', 'pc', 'pa']); }); await W.run(800);
  say('每台都看到打完、分数一样', [a, b, c].every(p => flat(p).includes('第 1/3 场打完')) && JSON.stringify(W.db().cup.score) === '{"pb":5,"pc":3,"pa":2}', W.db().cup); pres(W, c, 0); await W.run(1000); tap(a, '#cupNext'); await W.run(1500); say('闪断一秒的人照样有得玩', W.db().cup.i === 1 && W.db().g.ids.includes('pc'), W.db().g.ids); pres(W, c, 1); await W.run(2000);
});
test('杯赛：按开始那一秒闪断', async () => {
  const [W, a, b, c] = await room(3); await poolCup(W, a, { fill: 4 }); pres(W, c, 0); await W.run(1000); a.lobby.start(); await W.run(1500); say('闪断一秒的人照样在杯赛', W.db().g.cup === 1 && W.db().g.ids.includes('pc'), W.db().g.ids); pres(W, c, 1); await W.run(2000);
});
test('杯赛：抢同一个位置', async () => {
  const [W, a, b, c, d] = await room(4); await poolCup(W, a, { fill: 4, pair: 'self', fmt: 'ko' }); tap(a, '#start'); await W.run(1000); b.x('tqcSit')(1); c.x('tqcSit')(1); await W.run(2500); const s = W.db().tqSeat, l = s.pb === 1 ? c : b; say('只有一个人坐到', Object.keys(s).length === 1, s); say('没坐到的有讲一声', cnt(l.said, '这个位置有人了') === 1, l.said);
  tap(a, '#rdyGo'); await W.run(10); d.x('tqcSit')(3); await W.run(3000); const g = W.db(); say('同一秒开始：坐到，或讲一声', g.g.T.seats[3] === 'pd' && !cnt(d.said, '来不及') || cnt(d.said, '来不及换位置') === 1, [g.g.T.seats, d.said]); say('旧的位置不会留到下一场', !g.tqSeat, g.tqSeat);
});
test('杯赛：剩几分钟', async () => {
  const [W, a, b, c, d] = await room(4, { skew: [0, 45000, -45000, 0] }); await poolCup(W, a, { fill: 4, fmt: 'ko', lim: 6 }); a.lobby.start(); await W.run(14000); const t = [a, b, c, d].map(p => (flat(p).match(/剩 (\d+):(\d+)/) || []).slice(1)).map(m => (m.length ? m[0] * 60 + +m[1] : -1)); say('手机时间差 45 秒，剩的时间一样', t.every(x => x > 0) && Math.max(...t) - Math.min(...t) <= 3, t);
});
const btn=async(W,p,name,fn)=>{ const n=p.said.length; p.cut=1; fn(); await W.run(6500); say('没网按「'+name+'」有讲一句',p.said.length>n,p.said.slice(n)); p.cut=0; p.cutOff=0; await W.run(6000); };
test('没网按按钮',async()=>{ const [W,a,b,c]=await room(3); a.lobby.pickGame('tug'); await W.run(800);
  await btn(W,a,'帮我选',()=>a.lobby.spin()); await btn(W,a,'开始对决',()=>a.lobby.cupStart(5)); say('没有假的开始',W.db().phase==='lobby'&&a.st().phase==='lobby',[W.db().phase,a.st().phase]); await btn(W,a,'比分赛',()=>a.lobby.match(3)); tap(a,'#start'); await W.run(1500); await btn(W,b,'选队',()=>tap(b,'[data-pt="1"]')); await btn(W,b,'准备好了',()=>tap(b,'#rdyOk')); await btn(W,a,'直接开始',()=>tap(a,'#rdyGo')); await btn(W,a,'取消',()=>a.lobby.rdyCancel()); 
  await a.save(st=>{ st.rdy=null; st.cup={games:['sumo','tetris'],i:0,score:{},done:false,fin:false,n0:1}; return a.x('cupBegin')(st);}); await W.run(1500); a.save(st=>{a.x('award')(st,['pb','pc']);}); await W.run(1000); await btn(W,a,'下一场',()=>tap(a,'#cupNext')); say('断网按下一场没有跳场',W.db().cup.i===0&&a.st().cup.i===0); tap(a,'#cupNext'); await W.run(1500); say('连按两下只跳一场',W.db().cup.i===1); a.save(st=>{a.x('award')(st,['pc','pb']);}); await W.run(1000); tap(a,'#cupNext'); await W.run(1500); say('每台冠军一样',[a,b,c].every(p=>/阿二、阿三|阿三、阿二/.test(flat(p))),flat(b).slice(-200)); await btn(W,a,'再来一轮',()=>tap(a,'#cupAgain')); say('没有剩一半',!!W.db().cup,W.db().cup); if(has(a,'#cupAgain')){tap(a,'#cupAgain'); await W.run(3000);} say('再来一轮开了',W.db().phase==='play'&&W.db().cup.i>=0&&!W.db().cup.done,[W.db().phase,W.db().cup]); say('今晚排行每台一样，没有加两次',[a,b,c].every(p=>JSON.stringify(p.st().night)==='{"pb":5,"pc":5}'),[a,b,c].map(p=>p.st().night)); });
test('比分赛赢的时候断网',async()=>{ const [W,a,b,c]=await room(3); a.lobby.pickGame('sumo'); await W.run(500); a.lobby.match(3); await W.run(500); const go=async()=>{const h=[a,b,c].find(p=>p.x('role')==='host'); h.lobby.start(); await W.run(2500);}; await go(); W.cut('pb',9000); a.save(st=>{a.x('award')(st,['pb','pa']);}); await W.run(3000); a.lobby.giveHost('pc'); await W.run(12000); say('回来看到一样的大比分',new Set([a,b,c].map(p=>JSON.stringify(p.st().match))).size===1&&W.db().match.score.pb===1,[a,b,c].map(p=>p.st().match)); await go(); a.save(st=>{a.x('award')(st,['pa','pb']);}); await W.run(1000); await go(); c.save(st=>{c.x('award')(st,['pa']);}); await W.run(1500); say('3 局打完：阿一 2:1',W.db().match.done&&W.db().match.score.pa===2,W.db().match); const s=W.stats(); say('每人记 3 局',s.every(x=>x.plays===3)&&s.length===3,s.map(x=>[x.pid,x.plays])); say('排行每台一样',new Set([a,b,c].map(p=>JSON.stringify(p.st().night))).size===1); });
(async () => { for (const [n, f] of T) if (n.includes(only)) { console.log('── ' + n); try { await f(); } catch (e) { say(n + ' 跑不完', false, e.stack.slice(0, 500)); } } if (errs.length) say('没有报错', false, errs.slice(0, 5)); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0); })();
