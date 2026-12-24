// 🏎️ 漂移小车（2026-12-22 加）：一个人对电脑（不用网络）、转弯 / 甩尾喷火 / 加速带 / 跳台 / 障碍 / 水坑 / 礼物盒、5 种道具（被打的人自己判定）、
// 方向反了的提醒、算圈 + 跑完 + 结算 + 今晚积分、按钮不挡 HUD（直 390×760、横 740×360 / 844×390）、⚙️ 设定（拖方向盘、🌀 倾斜手机转弯，默认关、存在这台手机）、
// 准备画面可以先选转弯方式、2 个真人 + 电脑联机、红蓝组队、3D 载不到 / 太卡 → 2D、✈️ 离线模式整局。
const { boot, client, sleep, done } = require(require('path').join(process.cwd(),'test/lib'));
const X = (c, f, a) => c.ev(f, a);
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : x); };
const until = async (f, ms = 3000, step = 50) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const meId = c => X(c, () => window.__party.me.id);
// 测试中：3D 不要因为测试机慢自己换 2D、电脑先停着不用道具
const calm = (c, off = 1) => X(c, off => { const P = window.__party, k = P.x('kat'); P.x('KAT').SLOW = 9; if (k) { k.botsHold = 1; k.botsOff = off; } }, off);
const go = c => X(c, () => { const k = window.__party.x('kat'); if (k.tOff < 4) k.tOff = 4.05; }); // 跳过倒数
const car = (c, id) => X(c, id => { const P = window.__party, k = P.x('kat'), m = id ? P.x('katOf')(id) : k.me, r = v => Math.round(v * 100) / 100; return m && { x: r(m.x), z: r(m.z), h: r(m.h), v: r(m.v), y: r(m.y || 0), tot: r(m.tot), i: m.i, bo: r(m.bo || 0), bk: m.bk, sp: r(m.sp || 0), inv: r(m.inv || 0), sn: r(m.sn || 0), sh: r(m.sh || 0), sl: r(m.sl || 0), dr: m.dr, dd: m.dd, dc: r(m.dc || 0), it: m.it, itR: r(m.itR || 0), ww: r(m.ww || 0), fin: m.fin, lapN: m.lapN, cut: m.cut, sur: m.sur }; }, id);
const put = (c, f, lat = 0, v = 22, id) => X(c, ([f, lat, v, id]) => { const P = window.__party, k = P.x('kat'), m = id ? k.bots[id] : k.me; P.x('katPut')(m, f <= 1 ? Math.round(f * k.T.N) : f, lat, v); Object.assign(m, { sp: 0, inv: 0, sn: 0, sl: 0, bo: 0, bump: 0, st: 0 }); return m.i; }, [f, lat, v, id]);
const lapAt = (c, lap, f, id) => X(c, ([lap, f, id]) => { const P = window.__party, k = P.x('kat'), m = id ? k.bots[id] : k.me; P.x('katPut')(m, Math.round(f * k.T.N), 0, 24); m.tot = lap * k.T.N + m.pr; m.lapN = lap; Object.assign(m, { sp: 0, inv: 0, sn: 0 }); }, [lap, f, id]); // 摆到第 lap+1 圈、一圈的 f 那里
const inp = (c, o) => X(c, o => Object.assign(window.__party.x('kat').in, o), o);
const feedTxt = c => X(c, () => window.__party.x('kat').feed.map(f => f.h.replace(/<[^>]+>/g, '')).join(' | '));
// 按钮有没有盖住 HUD（名次、圈数、小地图、消息、中间的字、方向反了），按钮之间有没有叠、有没有跑出画面
const hudHit = (c, warn) => X(c, warn => {
  if (warn) { const e = document.querySelector('#katWarn'); e.classList.add('on'); e.textContent = '↩️ 方向反了！'; }
  const bad = [], hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, vis = e => e && e.offsetParent && getComputedStyle(e).display !== 'none';
  const rect = (q, e) => { const r = e.getBoundingClientRect(); return { n: q, x: r.left, y: r.top, w: r.width, h: r.height }; };
  const btn = ['#katL', '#katR', '#katWheel', '#katDrift', '#katItem', '#katSet', '#katCtr'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e)).map(([q, e]) => rect(q, e));
  const box = ['#katPos', '#katLap', '#katMap', '#katFeed', '#katMsg', '#katWarn'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e) && e.getBoundingClientRect().height > 2).map(([q, e]) => rect(q, e));
  for (const b of btn) { if (b.x < 0 || b.y < 0 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) bad.push(b.n + ' off screen'); for (const o of box) if (hit(b, o)) bad.push(b.n + ' covers ' + o.n); for (const o of btn) if (o !== b && o.n > b.n && hit(b, o)) bad.push(b.n + ' on ' + o.n); }
  for (const o of box) { if (o.x < -1 || o.x + o.w > innerWidth + 1) bad.push(o.n + ' off screen'); for (const q of box) if (q.n > o.n && hit(o, q)) bad.push(o.n + ' on ' + q.n); }
  return { bad, btn: btn.length, boxes: box.map(b => b.n).join(',') };
}, warn);
const fillFeed = c => X(c, () => { const k = window.__party.x('kat'); k.feed = []; for (let i = 0; i < 3; i++) k.feed.push({ h: `📢 <b>一个名字很长的人</b> 震到 <b>电脑 ${i + 1} 号也很长</b>`, t: performance.now(), me: !i }); k.feedDirty = 1; });
const use = (c, k) => X(c, k => { const P = window.__party, m = P.x('kat').me; m.it = k; m.sp = 0; return P.x('katUse')(m); }, k);

(async()=>{await boot({lat:20});let st;
  // ═══ 11) 2 个真人 + 电脑：准备画面、位置同步、道具（被打的人判定）、跑完 ═══
  const h = await client('房主'), code = (await h.st()).code, g = await client('朋友', { room: code }); const hid = await meId(h), gid = await meId(g);
  await sleep(600); await X(h, () => window.__party.lobby.pickGame('kart')); await sleep(300); await X(h, () => window.__party.lobby.opt('kart', 'trk', 1)); await sleep(300); await X(h, () => window.__party.lobby.opt('kart', 'laps', 2)); await sleep(300);
  await X(h, () => window.__party.lobby.ready()); await sleep(900);
  say('2 people: ready screen with the steering choice', (await h.has('#rdyBox')) && (await g.has('#katRdy')) && (await g.has('#katRdy [data-katctl="wheel"]')) && (await g.has('#katRdyTilt')));
  await g.shot('kart_ready', true);
  await g.click('#katRdy [data-katctl="wheel"]', 250);
  say('guest picks the wheel on the ready screen: saved on that phone only', (await X(g, () => window.__party.x('katSet').ctl === 'wheel' && document.querySelector('#katRdy [data-katctl="wheel"]').classList.contains('on'))) && (await X(h, () => window.__party.x('katSet').ctl === 'btn')));
  await g.click('#rdyOk', 300); await X(h, () => window.__party.lobby.start()); await sleep(1300);
  st = await h.st(); const hb = st.g.ids.filter(id => id.startsWith('bot'));
  say('networked race: 2 people + 4 computers, 2 laps, night street', st.phase === 'play' && st.g.ids.length === 6 && hb.length === 4 && st.g.laps === 2 && st.g.trk === 1, st.g.ids.length);
  say('not local mode with a friend in', !(await X(h, () => window.__party.x('katLocal')())));
  say('guest got the wheel, host the buttons', (await g.has('#katWheel')) && (await h.has('#katL')));
  await calm(h); await calm(g); await sleep(1200);
  say('host sees the guest, guest sees host + computers (positions arrive)', (await X(h, id => { const p = window.__party.x('kat').pos[id]; return !!p && p.tx != null; }, gid)) && (await X(g, ids => ids.every(id => { const p = window.__party.x('kat').pos[id]; return p && p.tx != null; }), [hid, ...hb])));
  say('computers run on the host phone only', (await X(h, () => Object.keys(window.__party.x('kat').bots).length)) === 4 && (await X(g, () => Object.keys(window.__party.x('kat').bots).length)) === 0);
  await g.shot('kart_net_count');
  await go(h); await go(g); await X(g, () => { window.__party.x('kat').autoMe = 1; }); const REC=(c,id)=>X(c,async id=>{const P=window.__party,k=P.x('kat'),o=[];let n=0,on=1;const f=()=>{n++;if(on)requestAnimationFrame(f)};requestAnimationFrame(f);const t0=Date.now();while(Date.now()-t0<9000){const m=id?P.x('katOf')(id):k.me;if(m)o.push([Date.now(),m.x,m.z,m.v]);await new Promise(r=>setTimeout(r,40));}on=0;return{o,fps:+(n/9).toFixed(1)}},id);
const [A,B]=await Promise.all([REC(g),REC(h,gid)]);const lag=[];for(const [t,x,z] of B.o){let b=1e9,at=0;for(const [u,p,q] of A.o){const d=Math.hypot(p-x,q-z);if(u<=t+60&&t-u<3000&&d<b){b=d;at=u}}if(b<2&&t-B.o[0][0]>1500)lag.push(t-at)}lag.sort((a,b)=>a-b);const Q=p=>lag[Math.floor(lag.length*p)];console.log('LAG ms p50',Q(.5),'p90',Q(.9),'max',lag[lag.length-1],'n',lag.length+'/'+B.o.length,'fps guest',A.fps,'host',B.fps);
  const gp = await car(g), gh = await car(h, gid);
  say('guest drives; host sees them close to where they really are', gp.tot > 3 && Math.hypot(gp.x - gh.x, gp.z - gh.z) < 9, JSON.stringify([gp.tot, Math.hypot(gp.x - gh.x, gp.z - gh.z).toFixed(1)]));
  // 道具：朋友按喇叭 → 房主自己的手机判定自己打转；旁边的电脑由房主手机判定
  await X(g, () => { window.__party.x('kat').autoMe = 0; }); const gi = await put(g, 0.1, 0, 0); await put(h, gi + 2, 3, 0); await put(h, gi + 2, -3, 0, hb[0]); await X(g, () => { const m = window.__party.x('kat').me; m.v = 0; }); await sleep(500);
  await X(g, () => { const P = window.__party, m = P.x('kat').me; m.it = 'horn'; }); await g.page.locator('#katItem').dispatchEvent('pointerdown', { pointerId: 8 });
  say('guest horn → host spins on the host phone', !!(await until(async () => (await car(h)).sp > 0.3, 3000, 60)));
  say('…and the computer next to them too (host decides)', (await car(h, hb[0])).sp > 0 || (await car(h, hb[0])).inv > 0);
  say('guest sees who got hit', !!(await until(async () => /震到/.test(await feedTxt(g)), 3000, 80)), await feedTxt(g));
console.log('FAILS',fails);process.exit(0);})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
