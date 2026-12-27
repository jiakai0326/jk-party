// 🎨 你画我猜：断网、重开网页之后，画每台一样；时间不会重新算；没人选词会自己选（纯 node，不开浏览器）。node test/t_gmb_draw.js
const T = require('./lib_gmb'); let bad = 0; const ok = (n, c, x) => { console.log((c ? '✅ ' : '❌ ') + n + (c || x === undefined ? '' : '　' + x)); if (!c) bad = 1; };
const cv = p => p.x('dg.canvas'), E = (x, y) => ({ pointerId: 1, clientX: x, clientY: y, preventDefault() {} }), pic = p => p.x('JSON.stringify(dg.strokes.filter(Boolean).map(s => s.p))'), sec = p => +(p.w.document.querySelector('#dgT') || {}).textContent;
const any = new Proxy(function () {}, { get: (t, x) => (x === Symbol.toPrimitive ? () => 0 : any), set: () => true, apply: () => any }); // 画布：记得住 onpointerdown，画上去的不看
const fix = p => { const d = p.w.document, o = d.createElement; d.createElement = t => (t === 'canvas' ? { getContext: () => any, getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 300 }), setPointerCapture() {}, style: {} } : o(t)); return p; }, back = async (W, id) => { const o = W.ph[id], p = fix(await T.phone(W, id, { skew: o.skew })); p.x('joinRoom')(W.code); await W.run(2500); return p; };
const line = async (W, p, y, n = 6) => { cv(p).onpointerdown(E(10, y)); for (let i = 1; i <= n; i++) { cv(p).onpointermove(E(10 + i * 12, y + i)); await W.run(60); } cv(p).onpointerup(E(0, 0)); await W.run(400); };
const go = async (sd, n, who) => { // who：画的人是不是房主
  T.seed(sd); const [W, ...L] = await T.room(n); L.forEach(fix); await T.begin(W, L, 'draw'); const H = T.host(L); await H.save(st => { const o = st.g.order, i = o.indexOf(H.id); o.splice(i, 1); who ? o.unshift(H.id) : o.push(H.id); st.g.di = 0; }); await W.run(600); const i = L.findIndex(p => p.id === W.db().g.order[0]); return { W, L, i, D: () => L[i], g: () => W.db().g };
};
const pick = async o => { const b = T.keys(o.D()).find(e => e.dataset && e.dataset.dgw); T.press(o.D(), b); await o.W.run(900); };
(async () => {
  let o = await go(3, 4), { W, L } = o; await pick(o); await line(W, o.D(), 20); await line(W, o.D(), 60); ok('画两笔，大家看到的一样', L.every(p => pic(p) === pic(o.D()) && pic(p).length > 40));
  const v = L.findIndex((p, i) => i !== o.i && p !== T.host(L)); W.cut(L[v].id, 6000); await W.run(1000); await line(W, o.D(), 90); await line(W, o.D(), 120); await W.run(9000); ok('猜的人断网 6 秒回来：断的时候画的也看得到', pic(L[v]) === pic(o.D()), `${JSON.parse(pic(L[v])).length} 笔 / ${JSON.parse(pic(o.D())).length} 笔`);
  L[v] = await back(W, L[v].id); await W.run(4000); ok('猜的人重开网页：画还在', pic(L[v]) === pic(L[o.i]) && pic(L[v]).length > 40);
  const was = pic(o.D()); L[o.i] = await back(W, o.D().id); await W.run(4000); ok('画的人重开网页：自己的画还在', pic(o.D()) === was, pic(o.D()).length); await line(W, o.D(), 150); await W.run(5000); ok('再画一笔：每台还是一样', L.every(p => pic(p) === pic(o.D())) && JSON.parse(pic(o.D())).length === 5, L.map(p => JSON.parse(pic(p)).length).join('/'));
  T.press(o.D(), T.keys(o.D()).find(e => e.id === 'dgUndo')); await W.run(5000); ok('收回一笔：每台一样', L.every(p => pic(p) === pic(o.D())) && JSON.parse(pic(o.D())).length === 4);
  T.press(o.D(), T.keys(o.D()).find(e => e.id === 'dgClr')); await W.run(5000); ok('清掉：每台都是空的', L.every(p => JSON.parse(pic(p)).length === 0));

  o = await go(5, 4); ({ W, L } = o); await pick(o); const t0 = W.now; await W.run(30000); const h = L.indexOf(T.host(L)); L[h] = await back(W, L[h].id); await W.run(1500); const s = L.map(sec); ok(`房主重开网页：剩几秒还是一样（${s.join(' / ')}）`, Math.max(...s) - Math.min(...s) <= 2); await W.until(() => o.g().ph !== 'draw', 90000); ok(`一轮还是 70 秒左右（${Math.round((W.now - t0) / 1000)} 秒）`, W.now - t0 < 78000);

  o = await go(7, 3, 1); ({ W, L } = o); await W.run(17500); W.cut(o.D().id, 13500); await W.run(13800); ok('画的人断网那几秒刚好到时间：还没选', o.g().ph === 'pick' && o.g().di === 0, o.g().ph); await W.run(9000); ok('回来之后自己选好，不会一直等', o.g().ph === 'draw' || o.g().di > 0, o.g().ph);
  console.log(bad ? '有红的' : '全部过'); process.exit(bad);
})().catch(e => { console.log('❌ 跑不完', e.stack); process.exit(1); });
