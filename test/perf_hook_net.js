// 🪝 勾勾乐网慢的时候看到的跟发生的差多少（量数字用，纯 node）：几部假手机打完整场，来回 RTT 毫秒 + 抖动 + 掉 5%
// node test/perf_hook_net.js [几场] [几个人] [模式 ffa|duel|team]；拿旧版比：GOU_SRC=旧的 g_hook.js
const { room } = require('./hook_room'), N = +(process.argv[2] || 12), NP = +(process.argv[3] || 4), MODE = process.argv[4] || 'ffa', ids = 'abcdefgh'.slice(0, NP).split('').map(c => 'p' + c);
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-'), q = (a, k) => (a.length ? Math.round(a.sort((x, y) => x - y)[Math.floor(a.length * k)]) : '-');
function play(rtt, slow) {
  const o = { hook: 0, noeff: 0, why: {}, far: 0, unseen: 0, dodged: 0, side: [], stop: [], dgN: 0, dgOk: 0, lag: [], late: 0, miss: 0, frames: 0, jump: 0, back: 0, pops: 0, same: 0, games: 0, pull: 0, pullJump: 0 };
  for (let s = 1; s <= N; s++) {
    const r = room({ ids, opt: { mode: MODE, pure: true, map: 'plaza', fill: false }, lat: rtt / 2, jit: rtt / 6, loss: 0.05, slow: slow ? [[ids[0], ids[1]]] : [], seed: s * 131 + rtt, db: 120 }), C = Object.values(r.ph), hz = {};
    for (const c of C) {
      c.x('((f, g) => { const h = gouOnHit; gouOnHit = m => { if (m.k === "h") f(m); h(m); if (m.k === "h") g(); }; })')(m => { c.aft = null;
        const g = c.g, me = g.me; if (m.by === c.id) { o.hook++; return; } if (m.to !== c.id) return;
        const why = me.out || me.hp <= 0 ? '已经倒下' : me.inv > 0 ? '无敌' : me.eat ? '被吞' : ''; if (why) { o.noeff++; o.why[why] = (o.why[why] || 0) + 1; return; }
        const h = g.hooks.find(h => h.by === m.by), d = h ? Math.hypot(h.x - me.x, h.y - me.y) : 1e9; if (!h) o.unseen++; else { const dx = me.x - h.ox, dy = me.y - h.oy, al = dx * Math.cos(h.a) + dy * Math.sin(h.a), sd = Math.abs(-dx * Math.sin(h.a) + dy * Math.cos(h.a)); o.side.push(sd); o.lag.push(al - h.d); if (al - h.d > 165) o.late++; if (sd > 46 + 24) o.miss++; if (d > 1e8) o.far++; } if (h && h.dgS) o.dodged++; if (g.dgW > 0 && h && h.st === 'back') o.dgOk++; const aft = () => { const k = g.hooks.find(x => x.by === m.by); if (k) o.stop.push(Math.hypot(k.x - me.x, k.y - me.y)); }; c.aft = aft;
      }, () => { if (c.aft) c.aft(); c.aft = null; });
      c.x('(f => { const h = gouPop; gouPop = (...a) => { if (/躲开了/.test(a[2])) f(); h(...a); }; })')(() => { o.dgN++; const h = c.g.hooks.slice().reverse().find(h => h.by !== c.id && h.st === 'back'); if (h) h.dgS = 1; });
      const last = {}; const fr = c.x('gouFrame'); let nb = {}; const on = c.x('GAMES').hook, om = on.onMsg; on.onMsg = m => { if (m.t === 'gob') nb[m.id] = 1; om.call(on, m); };
      c.x('(f => { const h = gouFrame; gouFrame = () => { h(); f(); }; })')(() => { const g = c.g, G = c.S.g; if (G.ph !== 'play' || !c.x('gouLive')()) { for (const k in last) delete last[k]; return; }
        for (const id of G.ids) { if (id === c.id) continue; const p = g.pos[id]; if (!p || p.out) { delete last[id]; continue; } const L = last[id]; if (L && !nb[id] && L.r === g.round) { const v = Math.hypot(p.x - L.x, p.y - L.y) / 0.025; if (p.pull || L.pull) { o.pull++; if (v > 2200) o.pullJump++; } else { o.frames++; if (v > 700) o.jump++; } } last[id] = { x: p.x, y: p.y, pull: !!p.pull, r: g.round }; nb[id] = 0; } });
    }
    r.run(12 * 60000); o.games++; const W = new Set(C.map(c => JSON.stringify([c.S.g.wins, c.S.g.win, c.S.g.ko, c.S.g.ph]))); if (W.size === 1 && C[0].S.g.ph === 'over') o.same++;
  }
  return o;
}
for (const slow of [0, 1]) for (const rtt of [60, 150, 300]) { const o = play(rtt, slow);
  if (process.env.GOU_CHECK && (o.stop.filter(d => d > 60).length > o.stop.length * 0.1 || o.pullJump > o.pull * 0.01 || o.dodged || o.same !== o.games)) { process.exitCode = 1; console.log('FAIL 停格时钩子没碰到人超过一成 / 被拉时跳 / 讲了躲开又被勾 / 分数不一样 ↓'); }
  console.log(`${slow ? '一对要经服务器' : '全部直连'} 来回 ${rtt}：勾中 ${o.hook}，对方没有真的被勾 ${pc(o.noeff, o.hook)} ${JSON.stringify(o.why)}｜被勾的人画面上：钩子从旁边差一个身位以上飞过还是被勾 ${pc(o.miss, o.side.length)}（偏 中间 ${q(o.side, 0.5)} 九成 ${q(o.side, 0.9)}）、钩子还差 0.15 秒以上才到就被勾 ${pc(o.late, o.lag.length)}（中间 ${q(o.lag, 0.5)} 九成 ${q(o.lag, 0.9)}）、完全没看到钩子 ${o.unseen}、讲「躲开了」${o.dgN} 次、同一条钩子讲了又被勾 ${o.dodged}、来得及收回 ${o.dgOk}｜勾中停格的画面：钩子没有碰到人 ${pc(o.stop.filter(d => d > 60).length, o.stop.length)}（差 九成 ${q(o.stop, 0.9)}）｜别人跳一下 ${pc(o.jump, o.frames)}、被拉时跳 ${pc(o.pullJump, o.pull)}｜分数每部一样 ${o.same}/${o.games}`); }
