// 滚球冲冲冲：每条跑道都要有走得过去的路，而且够难。纯 node，不开浏览器，大约半分钟。
// node test/t_slope_path.js [几个种子=300] [几米=5000] [app.js 的路径]   （拿旧的 app.js 来跑，难度那几项会红）
const fs = require('fs'), path = require('path');
const N = +process.argv[2] || 300, M = +process.argv[3] || 5000, F = process.argv[4] || path.join(__dirname, '../src/app.js'), H = 1 / 60;
const src = fs.readFileSync(F, 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('找不到 ' + a); return src.slice(i, j); };
const has3 = src.includes('function slRow3(');
const load = v3 => new Function('W0', 'H0', 'cv', 'const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), window = { devicePixelRatio: 1 }, me = { id: "a" }, nzAt = () => 0, pcolor = () => "#fff", pname = () => "阿明";\n' + cut('function rng32(', '\n') + '\n' + cut('const SL = {', 'let sl = null;') + `\nlet sl = { rows: new Map(), v2: true, v3: ${v3}, canvas: cv, others: {}, me: { z: 0, x: 0, v: 9, roll: 0 } };\n` + cut('const slR = ', 'function slFrame()') + cut('function slDraw(', 'GAMES.slope = {') + `; return { sl, SL, slStep, slR, slDraw, slV: ${v3} ? slV3 : slV, slMv: ${v3} ? slMv : null, bot: ${v3} ? slBot3 : null, v3: ${v3} };`);
let ops = 0, geo = 0; const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => { if (['fill', 'stroke', 'fillText', 'strokeText', 'fillRect'].includes(k)) ops++; if (k === 'lineTo') geo++; }), set: (o, k, v) => { o[k] = v; return true; } });
const cv = { clientWidth: 390, clientHeight: 700, width: 0, height: 0, getContext: () => ctx }, X2 = load(false)(390, 700, cv), X = has3 ? load(true)(390, 700, cv) : X2;
let bad = 0; const say = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x == null ? '' : '　' + x)); if (!ok) bad++; };
const seedOf = s => (s * 7919 + 13) % 1e6;
// 证人：像真人的手。位置 0.3 秒后才看到、过了关口 0.3 秒才开始换边、按键只有全力和放开、一按至少 0.08 秒，横移照 slStep。它走得完 = 这条路真的有活路
function witness(X, seed, end, lag) {
  const { SL, slStep, slR } = X, b = { z: 0, x: 0, vx: 0, v: SL.V0 }, hist = []; let key = 0, since = 9;
  while (b.z < end) {
    hist.push([b.z, b.x, b.vx, key]); since += H; const i = Math.max(0, hist.length - 1 - lag); let x = hist[i][1], vx = hist[i][2]; for (let q = i; q < hist.length - 1; q++) { vx += (hist[q + 1][3] * SL.STEER - vx) * H * 10; x += vx * H; }
    const row = slR(seed, Math.floor(hist[i][0] + b.v * 0.02)), w = row.w || 2, e = slR(seed, Math.floor(b.z)).off - SL.HALF + row.c + w / 2 - x - vx * 0.1, want = Math.abs(e) < (w === 1 ? 0.18 : 0.25) ? 0 : Math.sign(e);
    if (want !== key && since >= 0.08) { key = want; since = 0; }
    const hit = slStep(seed, b, key, H); if (hit) return [seed, Math.round(b.z), hit];
  }
  return null;
}
// 三种真人（下面 WHO）：只看得到画面上的洞和方块，不知道主路在哪；找最不用动的活路，看慢、看不准、会走神
const mk = X => { const { SL, slStep, slR, slV, slMv } = X, G = 4,NX=SL.LANES*G;
 function plan(seed,z,v,lx,h){ // 回传想去的格内位置
  const n=Math.min(60,Math.ceil(v*h.look)),z0=Math.floor(z),mx=Math.max(1,Math.ceil(SL.STEER*0.6/v*G*2)); // 两行一步
  const S=[];for(let k=0;k<n;k+=2){const c=new Float32Array(NX);for(let q=0;q<2;q++){const zz=z0+k+q,r=slR(seed,zz);if(r.air)continue;for(let i=0;i<NX;i++){const x=(i+.5)/G,l=Math.floor(x);let bad=!r.tiles[l]||r.blocks.includes(l);if(!bad&&r.mv)for(const m of r.mv)if(Math.abs(x-.5-slMv(m,zz))<.55)bad=1;if(bad)c[i]+=30;}}
   const d=c.slice();for(let i=0;i<NX;i++){if(c[i]<30&&((i&&c[i-1]>=30)||(i<NX-1&&c[i+1]>=30)||i===0||i===NX-1))d[i]+=.8;else if(c[i]<30&&(i<2||i>NX-3||c[i-2]>=30||c[i+2]>=30))d[i]+=.25;}S.push(d);}
  const N=S.length;let cost=S[N-1],nxt=[];for(let k=N-2;k>=0;k--){const c=new Float32Array(NX),p=new Int8Array(NX);for(let i=0;i<NX;i++){let b=1e9,bj=i;for(let j=Math.max(0,i-mx);j<=Math.min(NX-1,i+mx);j++){const q=cost[j]+Math.abs(i-j)*(.1+k*.012);if(q<b||(q===b&&Math.abs(i-j)<Math.abs(i-bj))){b=q;bj=j;}}c[i]=S[k][i]+b;p[i]=bj;}nxt[k]=p;cost=c;}
  let i=Math.max(0,Math.min(NX-1,Math.floor(lx*G)));const ah=Math.max(1,Math.round(v*.2/2));for(let k=0;k<Math.min(ah,N-1);k++)i=nxt[k][i];return (i+.5)/G;}
 return function run(seed,h,M,rnd){const b={z:0,x:0,vx:0,v:SL.V0},hist=[];let key=0,since=9,nap=0,th=0,tar=null,er=0;const L=Math.round(h.lag/H);
  while(b.z<M){hist.push([b.z,b.x,b.vx,key]);if(hist.length>40)hist.shift();since+=H;nap-=H;th-=H;
   if(nap<=0){if(rnd()<h.lapse*H*(1+b.v/20)){nap=.2+rnd()*h.nap;}
    const i=Math.max(0,hist.length-1-L);let x=hist[i][1],vx=hist[i][2];for(let q=i;q<hist.length-1;q++){vx+=(hist[q+1][3]*SL.STEER-vx)*H*10;x+=vx*H;}
    const zi=Math.floor(b.z),r=slR(seed,zi),off=r.off+(slR(seed,zi+1).off-r.off)*(b.z-zi);
    if(th<=0){th=h.tick*(.7+rnd()*.6);er=(rnd()+rnd()-1)*h.err;tar=plan(seed,hist[i][0]+b.v*h.lag*(1-(h.slow||0)),b.v,x-off+2.5,h);}
    const e=tar+er-2.5+off+(slR(seed,Math.floor(b.z+b.v*.12)).off-off)*(h.cv||1)-x-vx*.09;const want=Math.abs(e)<h.tol?0:Math.sign(e);if(want!==key&&since>=h.key){key=want;since=0;}}
   const hit=slStep(seed,b,key,H);if(hit)return [b.z,hit];}
  return [M,null];}};
const WHO = { '新手':{lag:.32,slow:.5,tick:.18,err:.55,tol:.25,key:.12,look:.95,lapse:.04,nap:.5}, '普通':{lag:.26,slow:.3,tick:.12,err:.42,tol:.22,key:.09,look:1.15,lapse:.02,nap:.35}, '厉害':{lag:.21,slow:0,tick:.08,err:.28,tol:.18,key:.06,look:1.5,lapse:.006,nap:.25}};
// 第二版的跑道没有写主路在哪，用旧的办法：0.1 秒换一次方向，把到得了的位置一直往前推，推到没有位置 = 死路
function reach(X, seed, end) {
  let z = 0, v = X.SL.V0, cur = new Map([[0, { x: 0, vx: 0 }]]);
  while (z < end) {
    const nx = new Map(); let z2 = z, v2 = v;
    for (const s of cur.values()) for (const st of [0, -1, 1]) { const b = { z, v, x: s.x, vx: s.vx }; let ok = true; for (let i = 0; i < 6 && ok; i++) if (X.slStep(seed, b, st, H)) ok = false; if (!ok) continue; z2 = b.z; v2 = b.v; const k = Math.round(b.x * 10) * 100 + Math.round(b.vx / 2); if (!nx.has(k)) nx.set(k, { x: b.x, vx: b.vx }); }
    if (!nx.size) return z; cur = nx; z = z2; v = v2;
  }
  return null;
}
const OLD_DRAW = [631, 941]; // 第二版一张画面平均画几次（v0.141.0 的代码、同样 1080 张量出来的）
module.exports = { witness, mk, WHO, X, X2 };
const med = (a, p = 0.5) => Math.round(a.slice().sort((q, w) => q - w)[Math.floor(p * (a.length - 1))]);
const dead = []; if (has3) for (let s = 0; s < N; s++) { const d = witness(X, seedOf(s), M, 18); if (d) dead.push(d); }
if (!has3) { let n = 0; for (let s = 0; s < 20; s++) if (reach(X, seedOf(s), 1500) != null) n++; say('旧跑道 20 条滚到 1500 m，死路 0 条', !n, n); } else say(`${N} 条跑道滚到 ${M} m，死路 0 条`, !dead.length, dead.length + ' 条 ' + JSON.stringify(dead.slice(0, 5)));
if (has3) {
  // 会跑的方块：跑的范围永远不进主路；换别的时间到（把它们的位置整批挪开）一样走得完
  let mv = 0, inn = 0; const d2 = []; for (let s = 0; s < 80; s++) for (const ph of [1.6, 3.1, 4.7]) { const seed = seedOf(s + 5000); X.slR(seed, M); for (let z = 0; z < M; z++) { const r = X.slR(seed, z); if (!r.mv) continue; for (const m of r.mv) { if (ph === 1.6) mv++; if (m.a < r.c + r.w && m.b > r.c - 1) inn++; m.p += 1.57; } } const d = witness(X, seed, M, 18); if (d) d2.push(d); }
  say('会跑的方块不进主路，换三种时间到都走得完', mv > 1000 && !inn && !d2.length, `${mv} 个，进主路 ${inn}，走不完 ${d2.length}`);
  const cnt = {}; for (let s = 0; s < 40; s++) for (let z = 300; z < 1500; z++) { const k = X.slR(seedOf(s), z).s; cnt[k] = (cnt[k] || 0) + 1; } say('1500 m 内六种花样都有', ['zig', 'door', 'bridge', 'alley', 'mover', 'jump'].every(k => cnt[k] > 800), JSON.stringify(cnt));
  let see = 9; for (let z = 0; z < 9000; z += 50) see = Math.min(see, (X.SL.VIEW - 5) / X.slV(z)); say('前面的东西至少 1 秒前已经画出来', see >= 1.5, `最快的时候也有 ${see.toFixed(2)} 秒`);
  let one = 9; const solo = r => r.w === 1 && r.tiles.filter(Boolean).length === 1; for (let s = 0; s < 60; s++) for (let z = 200; z < M; z++) { const a = X.slR(seedOf(s), z); if (!solo(a) || solo(X.slR(seedOf(s), z - 1))) continue; let q = z - 1; while (X.slR(seedOf(s), q).c === a.c && X.slR(seedOf(s), q).w === 1) q--; one = Math.min(one, (z - q) / X.slV(z)); } say('一格宽的桥前面有空地对准', one > 0.6, one.toFixed(2) + ' 秒以上');
  const A = JSON.stringify([10, 900, 4000].map(z => X.slR(77, z))); for (let s = 0; s < 9; s++) X.slR(s, 10); X.slR(77, 4000); say('同一个种子每台手机铺出来一样', A === JSON.stringify([10, 900, 4000].map(z => X.slR(77, z))));
  const bz = q => { const o = []; for (let i = 0; i < 60; i++) { const b = { z: 0, x: 0, vx: 0, v: 9, skill: q }, sd = seedOf(i); while (b.z < 4000 && !X.slStep(sd, b, X.bot(sd, b, H), H)); o.push(b.z); } return med(o); }, bs = [0, 0.35, 0.7].map(bz); say('电脑球水平有差别', bs[0] < bs[1] && bs[1] < bs[2] && bs[0] > 120, bs.join(' / ') + ' m');
  const draw = Y => { ops = geo = 0; for (let s = 0; s < 20; s++) for (let z = 0; z < 2000; z += 37) { Object.assign(Y.sl.me, { z, x: Y.slR(seedOf(s), z).off }); Y.slDraw({ seed: seedOf(s), ids: ['a'] }, 5); } return [ops / 1100, geo / 1100]; }, o3 = draw(X); say('一张画面画的东西没有比第二版（v0.141）多 10%', o3[0] <= OLD_DRAW[0] * 1.1 && o3[1] <= OLD_DRAW[1] * 1.1, `填色、描边 ${o3[0].toFixed(0)} 次（以前 ${OLD_DRAW[0]}），线 ${o3[1].toFixed(0)} 条（以前 ${OLD_DRAW[1]}）`);
  X2.sl.rows.clear(); const v2 = []; for (let s = 0; s < 20; s++) { const d = reach(X2, seedOf(s), 1500); if (d != null) v2.push(d); } say('旧版手机开的房（第二版跑道）照旧走得完', !v2.length, v2.length + ' 条走不完');
}
const run = mk(X), R = {}; for (const k in WHO) { const o = []; for (let s = 0; s < 150; s++) { let a = s * 977 + 5; const rnd = () => (a = (a * 16807 + 11) % 2147483647) / 2147483647; rnd(); rnd(); o.push(run(seedOf(s), WHO[k], 6000, rnd)[0]); } R[k] = o; console.log(`  ${k}：一半的人滚到 ${med(o)} m（中间一半 ${med(o, 0.25)}～${med(o, 0.75)}，最好的一成 ${med(o, 0.9)}）`); }
say('新手 150 m 以上', med(R['新手']) >= 150); say('普通人 350～700 m', med(R['普通']) >= 350 && med(R['普通']) <= 700); say('厉害的人 900～1800 m', med(R['厉害']) >= 900 && med(R['厉害']) <= 1500 && med(R['厉害'], 0.75) <= 2000);
console.log(bad ? '✗ 红了 ' + bad : '✓ 全过'); process.exit(bad ? 1 : 0);
