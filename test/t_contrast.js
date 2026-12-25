// 👀 白天的画面：每一页、每一张弹出来的卡，字都要看得清楚（2026-12-25「读不到都看不到」：更新卡底是黑的、字也是深的）
// 每段字拿自己的颜色跟后面叠起来的底色比；底是渐变就拿每一个颜色、最差的来算。BASE=1 只列出来不算红
const { boot, client, sleep, done } = require('./lib');
const SCAN = () => {
  const P = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v[3] == null ? 1 : v[3]]; };
  const mix = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1), lum = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const rat = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }, SKY = [[188, 220, 251, 1], [124, 191, 255, 1]], out = {};
  const back = e => { // 从自己往外找，直到不透明的底；渐变的每个颜色都算一条
    const lay = []; for (let n = e; n && n !== document.documentElement; n = n.parentElement) { const s = getComputedStyle(n), g = s.backgroundImage !== 'none' ? (s.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(P) : [], c = P(s.backgroundColor);
      if (/url\(/.test(s.backgroundImage) && !g.length) return null; if (g.length) lay.push(g); if (c && c[3] > 0) lay.push([c]); if ((g.length && g.every(x => x[3] >= 0.98)) || (c && c[3] >= 0.98)) break; if (s.position === 'fixed' && n.parentElement !== document.body && !lay.length) continue; }
    let B = lay.length && lay[lay.length - 1].every(x => x[3] >= 0.98) ? lay.pop() : SKY; for (const l of lay.reverse()) B = l.flatMap(t => B.map(b => mix(t, b))).slice(0, 40); return B; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t; (t = w.nextNode()); ) { const s = t.data.trim(); if (!s || !/[\p{L}\p{N}]/u.test(s)) continue; const e = t.parentElement; if (/^(SCRIPT|STYLE|OPTION)$/.test(e.tagName) || e.closest('svg,[disabled],[aria-disabled=true],.tx,.gt-t,.gs-h,#rmCode')) continue;
    const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue; let op = 1; for (let n = e; n && n !== document.body; n = n.parentElement) op *= +getComputedStyle(n).opacity; if (op < 0.35) continue;
    if ([...(e.closest('button,a,.gt,[data-game]') || e).querySelectorAll('img,canvas')].some(i => { const q = i.getBoundingClientRect(); return q.left <= b.left + 1 && q.right >= b.right - 1 && q.top <= b.top + 1 && q.bottom >= b.bottom - 1; })) continue; // 压在图片上的字（封面）
    const x = Math.min(innerWidth - 2, Math.max(1, b.x + Math.min(b.width / 2, 40))), y = b.y + b.height / 2; if (y > 0 && y < innerHeight) { const h = document.elementFromPoint(x, y); if (h && !(e.contains(h) || h.contains(e))) continue; } // 被上面的卡盖住；.tx .gt-t .gs-h #rmCode = 压在封面图上的白字，截图看过
    const c = P(cs.webkitTextFillColor && cs.webkitTextFillColor !== cs.color ? cs.webkitTextFillColor : cs.color); if (!c || !c[3]) continue; const B = back(e); if (!B) continue; const q = Math.min(...B.map(b => rat(mix([c[0], c[1], c[2], c[3] * op], b), b))), big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.5 && +cs.fontWeight >= 700);
    if (q < (big ? 2.4 : 3)) { const k = (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : '')) + ' < ' + ((e.parentElement && (e.parentElement.id || (typeof e.parentElement.className === 'string' && e.parentElement.className.split(' ')[0]))) || ''); if (!out[k]) out[k] = q.toFixed(1) + ' 「' + s.slice(0, 14) + '」'; } }
  return out;
};
(async () => {
  let bad = 0, seen = 0; await boot({ lat: 5 }); const c = await client('家凯', { perm: ['microphone'] }), X = (f, a) => c.ev(f, a);
  const look = async (n, must) => { await sleep(450); const has = !must || (await X(q => !!document.querySelector(q), must)); const r = await X(SCAN), k = Object.keys(r); seen++; if (!has || k.length) bad++; console.log(!has || k.length ? 'FAIL' : 'ok  ', n, has ? '' : '（没有打开）', k.map(q => `\n       ${q} ${r[q]}`).join('')); if (process.env.SHOT) await c.shot('ct_' + n.replace(/\W+/g, '_') + seen); };
  const E = s => X(s => { try { window.__party.x(s); } catch (e) { return String(e); } }, s), shut = () => X(() => { for (const q of ['#menuX', '#nwOk', '#nwX', '#gsX', '#ivX', '.sheetbg #x', '#admX', '#sndYes']) { const b = document.querySelector(q); if (b) b.click(); } document.querySelectorAll('.mic-card,.snd-card,.chx-pk').forEach(e => e.remove()); });
  await X(() => { for (let i = 0; i < 3; i++) window.__party.lobby.bot(); }); await sleep(600); await look('房间', '.lobby');
  const M = async (id, n) => { await E('ui.menu=true'); await E("render('ov')"); await sleep(250); if (!id) return look(n, '#menuBox'); const b = await c.page.$('#' + id); if (!b) { bad++; return console.log('FAIL 没有这个按钮', id); } await X(i => document.getElementById(i).click(), id); await sleep(700); await look(n); await X(() => history.length); await E('ui.menu=false'); await shut(); const k = await c.page.$('#bk'); if (k) await k.click(); await E('render(true)'); await sleep(300); };
  await M('', '菜单'); await E('ui.menu=false'); await E('render(true)');
  await E('ui.iv=true'); await E('render(true)'); await look('叫朋友', '.sheet'); await E('ui.iv=false'); await E('render(true)');
  await E('ui.cup=true'); await E('render(true)'); await look('杯赛', '.sheet'); await E('ui.cup=false'); await E('render(true)');
  await E("admin.pw='x'"); await E('admin.fb=[{id:1,at:Date.now(),name:"阿明",game:"勾勾乐",msg:"很好玩",done:false},{id:2,at:Date.now(),name:"",game:"",msg:"改好的",done:true}]'); await E('ui.admin=true'); await E('render(true)'); await look('超级管理', '.sheet'); await E('ui.admin=false'); await E('render(true)');
  await E('ui.pkOn=true'); await E('render(true)'); await look('换游戏', '#allTiles'); for (const k of (process.env.KEYS || 'hook,ndg,kart,hide,pool8,wyr,avalon').split(',')) { await E(`ui.gs='${k}'`); await E('render(true)'); await look('设定 ' + k, '.gsheet'); } await E('ui.gs=null'); await E('ui.pkOn=false'); await E('render(true)');
  await M('mStats', '每个人的数据表'); await E('render(true)'); await M('mBoard', '排行榜和战绩'); await E('render(true)'); await M('mMic', '麦克风'); await E('fx.toast("测试的小提示 abc")'); await look('小提示'); await M('mChar', '换角色');
  await c.page.goto(c.page.url().split('?')[0]); await sleep(1200);
  await E('newsClose()'); await E('newsCard(NEWS_ON.slice(0,3))'); await look('更新卡', '#nwCard'); { const v = await X(() => ['.sh-top h1', '.sh-top button', '#shMore', '.sh-p b'].filter(q => { const e = document.querySelector(q); if (!e) return false; const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return h && !h.closest('#newsLay'); })); if (v.length) bad++; console.log(v.length ? 'FAIL' : 'ok  ', '大厅的东西不会盖住弹出来的卡', v.join(' ')); } await E('newsAll()'); await look('更新全部', '#nwBox'); await E('newsClose()');
  await E("newsRemote='9.9.9'"); await E('newsBar()'); await look('有新版的横条', '#newsBar'); await E("newsRemote=null"); await E('newsBar()');
  for (const t of ['hall', 'games', 'new', 'chal', 'me']) { await c.page.click(`[data-nav=${t}]`).catch(() => {}); await look('页 ' + t, '.sh'); }
  await E('sndFix()'); await sleep(1500); await look('没有声音的卡', '#sndCard'); await shut();
  await c.page.goto(c.page.url().split('?')[0] + '?room=ABCD'); await sleep(1000); await look('朋友的链接'); await c.page.goto(c.page.url().split('?')[0]); await sleep(1000); await E('newsClose()');
  console.log(seen + ' 个画面'); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', await done([])); process.exit(bad && !process.env.BASE ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
