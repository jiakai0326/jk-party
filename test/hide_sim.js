// 躲猫猫一局一局很快打完，看谁赢、多久被抓（纯 node）：node test/hide_sim.js [几场] [n=4,6,10] [d=1] [me=ai|new|still] [T=90] [map=house]
// me：ai = 我也用电脑的脑袋；new = 第一次玩的真人来抓（看 hide_new.js）；seek=1 = 每一局都是我抓，seek=0 = 每一局都是我躲
const H = require('./lib_hdr'), A = Object.fromEntries(process.argv.slice(3).map(s => s.split('='))), N = +process.argv[2] || 6;
(async () => {
  for (const n of (A.n || '4,6,10').split(',')) for (const d of (A.d || '1').split(',')) {
    const R = { hid: 0, got: 0, all: 0, r: 0, t: [], end: [], wr: 0, sk: 0, tn: 0, mine: [], mineLive: 0, mineR: 0, myC: [], first: [] };
    const [W, a] = await H.room(1);
    if (A.me === 'new') a.x('hidBotSeek = ((f, n) => (G, b, dt) => (b.id === me.id ? n : f)(G, b, dt))(hidBotSeek, ' + require('./hide_new') + '), 0');
    if (A.seek) a.x('hidRoles = (f => (ids, n) => f(ids, n).map(r => (r.includes(me.id) === ' + (A.seek === '1') + ' ? r : r.includes(me.id) ? r.map(i => (i === me.id ? ids.find(j => !r.includes(j)) : i)) : [me.id, ...r.slice(1)])))(hidRoles), 0');
    for (let g = 0; g < N; g++) {
      if (g) { a.lobby.toLobby(); await H.run(W, 800); }
      await H.begin(W, [a], { map: A.map || 'mix', n: 3, T: +A.T || 0 || a.x('GAMES').hide.defaults.T, fill: +n, diff: +d }); const h = a.h(), me = 'pa'; if (A.me !== 'still') h.auto = 1; else h.auto = 0;
      let last = ''; const t0 = W.now;
      while (a.G() && a.G().ph !== 'over' && W.now - t0 < 900000) {
        h.fast = 12; await W.run(200); const G = a.G(); if (!G) break;
        if (G.ph === 'rev' && last !== G.rn + 'rev') { last = G.rn + 'rev'; const sk0 = G.sk[G.rn], hs = G.ids.filter(i => !sk0.includes(i)), got = G.got || {}, ts = hs.filter(i => got[i]).map(i => got[i].t).sort((x, y) => x - y);
          R.r++; R.hid += hs.length; R.got += ts.length; if (ts.length === hs.length) R.all++; R.t.push(...ts); R.end.push(ts.length === hs.length ? ts[ts.length - 1] : G.T); if (ts.length) R.first.push(ts[0]); for (const i of G.ids) { const s = h.stat[i]; if (s) { R.wr += s.wr; R.tn += s.tn; } }
          if (hs.includes(me)) { R.mineR++; if (!got[me]) R.mineLive++; else R.mine.push(got[me].t); } else R.myC.push((h.stat[me] || {}).ct || 0); }
      }
    }
    const av = L => (L.length ? (L.reduce((x, y) => x + y, 0) / L.length).toFixed(0) : '-');
    console.log(`${n} 人 难度 ${d}：抓到 ${(R.got / R.hid * 100).toFixed(0)}% · 全部抓到的局 ${(R.all / R.r * 100).toFixed(0)}%（${R.r} 局）· 第一个 ${av(R.first)}s 平均 ${av(R.t)}s · 一局 ${av(R.end)}s · 戳错/局 ${(R.wr / R.r).toFixed(1)} 出声/局 ${(R.tn / R.r).toFixed(1)} · 我躲：活 ${R.mineLive}/${R.mineR} 被抓 ${av(R.mine)}s · 我抓：${av(R.myC.map(x => x * 100))}% 个`);
    if (W.err.filter(e => !/chxImC/.test(e)).length) console.log('ERR', W.err.slice(0, 3));
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
